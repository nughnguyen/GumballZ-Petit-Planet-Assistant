import { normalizeAgentConfigs } from '@/types/interface';
import { flushFileLogs, loggers } from '@/utils/logger';
import { isTauri } from '@/utils/paths';
import { useAppStore } from '@/stores/appStore';

import { maaService } from './maaService';

const log = loggers.task;

const STOP_TIMEOUT_MS = 8000;
const STOP_AFTER_AGENT_TIMEOUT_MS = 3000;
const STOP_REPOST_INTERVAL_MS = 800;
const STOP_POLL_INTERVAL_MS = 100;

const stopPromises = new Map<string, Promise<boolean>>();

/**
 * 用户主动停止的标记：停止是异步链路（等后端确认、关闭 agent），期间后端状态刷新
 * 可能先于 cleanupTaskState 把 isRunning 置 false，此时 instanceTaskStatus 仍是旧值。
 * 运行结果通知在结算时消费该标记，据此明确区分「自然结束」与「手动停止」，
 * 不再依赖状态字段的更新时序。
 */
const manualStopRequests = new Set<string>();

export function consumeManualStopRequested(instanceId: string): boolean {
  return manualStopRequests.delete(instanceId);
}

export function clearManualStopRequested(instanceId: string): void {
  manualStopRequests.delete(instanceId);
}

function isInstanceNotFoundError(error: unknown): boolean {
  const message = error instanceof Error ? error.message : String(error ?? '');
  return message.includes('Instance not found');
}

async function waitForTaskStop(instanceId: string, timeoutMs: number = STOP_TIMEOUT_MS) {
  const start = Date.now();
  let lastPost = start;

  while (Date.now() - start < timeoutMs) {
    try {
      const running = await maaService.isRunning(instanceId);
      if (!running) {
        return true;
      }
    } catch (error) {
      if (isInstanceNotFoundError(error)) {
        return true;
      }
      log.warn(`[task-stop#${instanceId}] Truy vấn trạng thái chạy thất bại, tiếp tục chờ:`, error);
    }

    if (Date.now() - lastPost >= STOP_REPOST_INTERVAL_MS) {
      lastPost = Date.now();
      try {
        await maaService.stopTask(instanceId);
      } catch (error) {
        if (isInstanceNotFoundError(error)) {
          return true;
        }
        log.warn(`[task-stop#${instanceId}] Gửi lại yêu cầu dừng thất bại:`, error);
      }
    }

    await new Promise((resolve) => setTimeout(resolve, STOP_POLL_INTERVAL_MS));
  }

  return false;
}

function cleanupTaskState(instanceId: string) {
  const state = useAppStore.getState();
  state.updateInstance(instanceId, { isRunning: false });
  state.setInstanceTaskStatus(instanceId, null);
  state.setInstanceCurrentTaskId(instanceId, null);
  state.clearScheduleExecution(instanceId);
}

export async function stopInstanceTasks(instanceId: string): Promise<boolean> {
  const existing = stopPromises.get(instanceId);
  if (existing) {
    return existing;
  }

  const stopPromise = (async () => {
    log.info(`[task-stop#${instanceId}] Dừng nhiệm vụ`);
    manualStopRequests.add(instanceId);
    let succeeded = false;

    try {
      try {
        await maaService.stopTask(instanceId);
      } catch (error) {
        if (isInstanceNotFoundError(error)) {
          log.info(`[task-stop#${instanceId}] Thực thể không tồn tại, bỏ qua lỗi stop đầu tiên`);
        } else {
          let stillRunning = true;
          try {
            stillRunning = await maaService.isRunning(instanceId);
          } catch (checkError) {
            if (isInstanceNotFoundError(checkError)) {
              stillRunning = false;
            } else {
              log.warn(`[task-stop#${instanceId}] Sau khi stop đầu tiên thất bại thăm dò sống bất thường, xử lý như vẫn đang chạy:`, checkError);
              stillRunning = true;
            }
          }
          if (stillRunning) {
            throw error;
          }
          log.info(`[task-stop#${instanceId}] Tasker đã dừng, bỏ qua lỗi stop đầu tiên`);
        }
      }

      const agentConfigs = normalizeAgentConfigs(useAppStore.getState().projectInterface?.agent);
      const hasAgents = !!(agentConfigs && agentConfigs.length > 0);
      let agentStopped = false;

      let stopped = await waitForTaskStop(instanceId);
      if (!stopped && hasAgents) {
        // Agent 进程异常退出/卡死时，Tasker 可能仍在等待旧 Agent IPC 超时；
        // 先断开 AgentClient 以解除阻塞，再做一次短轮询确认任务真正停止。
        log.warn(`[task-stop#${instanceId}] Chờ nhiệm vụ dừng quá thời gian, thử ngắt Agent rồi tiếp tục chờ`);
        agentStopped = true;
        try {
          await maaService.stopAgent(instanceId);
        } catch (error) {
          log.warn(`[task-stop#${instanceId}] Ngắt Agent dự phòng quá thời gian thất bại:`, error);
        }
        try {
          await maaService.stopTask(instanceId);
        } catch (error) {
          if (!isInstanceNotFoundError(error)) {
            log.warn(`[task-stop#${instanceId}] Sau khi ngắt Agent gửi lại yêu cầu dừng thất bại:`, error);
          }
        }
        stopped = await waitForTaskStop(instanceId, STOP_AFTER_AGENT_TIMEOUT_MS);
      }

      if (!stopped) {
        log.warn(`[task-stop#${instanceId}] Chờ nhiệm vụ dừng quá thời gian, giữ trạng thái chạy`);
        return false;
      }

      if (hasAgents && !agentStopped) {
        try {
          await maaService.stopAgent(instanceId);
        } catch (error) {
          log.warn(`[task-stop#${instanceId}] Dừng Agent thất bại, tiếp tục dọn trạng thái phía trước:`, error);
        }
      }

      cleanupTaskState(instanceId);
      succeeded = true;
      return true;
    } finally {
      if (!succeeded) {
        manualStopRequests.delete(instanceId);
      }
      stopPromises.delete(instanceId);
    }
  })();

  stopPromises.set(instanceId, stopPromise);
  return stopPromise;
}

export async function stopInstanceTasksAndExitApp(instanceId: string): Promise<boolean> {
  const stopped = await stopInstanceTasks(instanceId);
  if (!stopped) {
    return false;
  }

  if (!isTauri()) {
    return true;
  }

  await flushFileLogs(1500);
  const { exit } = await import('@tauri-apps/plugin-process');
  await exit(0);
  return true;
}
