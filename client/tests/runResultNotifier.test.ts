import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

// ---------------------------------------------------------------------------
// The notifier is the only place where "what was reported" is decided. These
// tests drive it through the real zustand store with the network/backend edges
// mocked, so the store-driven run start/stop, mapping replay and settlement
// grace keep their real wiring.
// ---------------------------------------------------------------------------
const h = vi.hoisted(() => ({
  callback: null as null | ((message: string, details: any) => void),
  stopRequests: new Set<string>(),
  manualStop: false,
  scheduleMark: null as null | { policyName: string; slotLabel: string; at: number },
  dispatch: vi.fn(async (..._args: unknown[]) => {}),
  fishingSummary: vi.fn(async (..._args: unknown[]) => null as { catches: number; rareFish: [] } | null),
}));

vi.mock('@/i18n', async () => {
  const localeModule = await import('@/i18n/locales/vi-VN');
  const messages = localeModule.default as unknown as Record<string, unknown>;
  const lookup = (key: string): string => {
    let current: unknown = messages;
    for (const part of key.split('.')) {
      if (typeof current !== 'object' || current === null) return key;
      current = (current as Record<string, unknown>)[part];
    }
    return typeof current === 'string' ? current : key;
  };
  const translate = (key: string, options?: Record<string, string | number>): string => {
    const template = lookup(key);
    if (!options) return template;
    return template.replace(/\{\{(\w+)\}\}/g, (match, name: string) =>
      name in options ? String(options[name]) : match,
    );
  };
  return {
    default: {
      language: 'vi-VN',
      t: translate,
      changeLanguage: async () => {},
      on: () => {},
      off: () => {},
    },
    getInterfaceLangKey: () => 'vi-VN',
    setLanguage: async () => {},
  };
});

vi.mock('@/services/maaService', () => ({
  maaService: {
    onCallback: (callback: (message: string, details: any) => void) => {
      h.callback = callback;
      return Promise.resolve(() => {
        if (h.callback === callback) h.callback = null;
      });
    },
    takeStopRequest: async (instanceId: string) => h.stopRequests.delete(instanceId),
  },
}));

vi.mock('@/services/scheduleService', () => ({
  consumeScheduleTrigger: () => {
    const mark = h.scheduleMark;
    h.scheduleMark = null;
    return mark;
  },
}));

vi.mock('@/services/taskStopService', () => ({
  consumeManualStopRequested: () => {
    const value = h.manualStop;
    h.manualStop = false;
    return value;
  },
  clearManualStopRequested: () => {
    h.manualStop = false;
  },
}));

vi.mock('@/services/configService', () => ({
  saveConfig: async () => {},
}));

vi.mock('@/services/credentialService', () => ({
  setCredential: async () => ({}),
  deleteCredential: async () => ({}),
  getCredentialStatus: async () => ({}),
}));

vi.mock('@tauri-apps/api/core', () => ({
  invoke: vi.fn(async () => undefined),
}));

vi.mock('@/utils/sendExternalNotification', () => ({
  dispatchExternalNotification: h.dispatch,
}));

vi.mock('@/utils/fishingSummary', () => ({
  loadFishingAggregate: h.fishingSummary,
  formatFishingSummary: (summary: { catches: number }) => 'Cá câu được: ' + summary.catches,
}));

import { useAppStore } from '@/stores/appStore';
import type { ExternalNotificationSettings } from '@/types/config';
import type { Instance, SelectedTask } from '@/types/interface';
import { createRunResultNotifier } from '@/utils/useRunResultNotifier';

const SUCCEEDED = 'Tasker.Task.Succeeded';
const FAILED = 'Tasker.Task.Failed';

const INSTANCE_ID = 'instance-1';
const SECOND_INSTANCE_ID = 'instance-2';
const FIRST_TASK_SELECTED_ID = 'task-1';

const CONFIG = { id: 'config-1', type: 'customWebhook' } as never;

const initialState = useAppStore.getState();

function buildSelectedTask(
  id = FIRST_TASK_SELECTED_ID,
  overrides: Record<string, unknown> = {},
): SelectedTask {
  return {
    id,
    taskName: 'daily_routine',
    customName: '',
    enabled: true,
    optionValues: {},
    expanded: true,
    ...overrides,
  } as unknown as SelectedTask;
}

function buildInstance(overrides: Partial<Instance> = {}): Instance {
  return {
    id: INSTANCE_ID,
    name: '主账号',
    controllerName: 'win32_ctrl',
    resourceName: 'default',
    isRunning: false,
    selectedTasks: [buildSelectedTask()],
    ...overrides,
  } as unknown as Instance;
}

function setNotification(
  delivery: Partial<ExternalNotificationSettings['delivery']> = {},
): void {
  useAppStore.setState({
    externalNotification: {
      delivery: { enable: true, sendWhenComplete: true, sendWhenError: true, ...delivery },
      configs: [CONFIG],
    } as unknown as ExternalNotificationSettings,
  });
}

function setTaskNames(names: Record<number, string>): void {
  useAppStore.setState((state) => ({ taskIdToName: { ...state.taskIdToName, ...names } }));
}

function mapTasks(mapping: Record<string, string>, instanceId = INSTANCE_ID): void {
  useAppStore.setState((state) => ({
    maaTaskIdMapping: {
      ...state.maaTaskIdMapping,
      [instanceId]: mapping as unknown as Record<number, string>,
    },
  }));
}

function startInstances(instances: Instance[] = [buildInstance()]): void {
  useAppStore.setState({
    instances: instances.map((instance) => ({ ...instance, isRunning: true })),
  });
}

function stopInstances(instanceIds: string[] = [INSTANCE_ID]): void {
  useAppStore.setState({
    instances: useAppStore
      .getState()
      .instances.map((instance) =>
        instanceIds.includes(instance.id) ? { ...instance, isRunning: false } : instance,
      ),
  });
}

function fire(
  message: string,
  taskId: number | undefined,
  extra: Record<string, unknown> = {},
): void {
  if (!h.callback) throw new Error('notifier 尚未注册 MAA 回调');
  h.callback(message, { task_id: taskId, entry: 'daily_routine', ...extra });
}

/** Flush the microtask + macrotask chain (queueMicrotask → settle → awaits). */
async function flush(rounds = 8): Promise<void> {
  for (let index = 0; index < rounds; index += 1) {
    await Promise.resolve();
    await new Promise<void>((resolve) => {
      setTimeout(resolve, 0);
    });
  }
}

/** Flush while fake timers are active. */
async function flushFake(rounds = 8): Promise<void> {
  for (let index = 0; index < rounds; index += 1) {
    await vi.advanceTimersByTimeAsync(1);
  }
}

function firstReport(): { title: string; content: string } {
  const call = h.dispatch.mock.calls[0];
  return { title: String(call?.[1] ?? ''), content: String(call?.[2] ?? '') };
}

let cleanup: (() => void) | null = null;

function startNotifier(): void {
  cleanup = createRunResultNotifier();
}

beforeEach(() => {
  h.callback = null;
  h.stopRequests.clear();
  h.manualStop = false;
  h.scheduleMark = null;
  h.dispatch.mockClear();
  h.fishingSummary.mockReset();
  h.fishingSummary.mockResolvedValue(null);
  useAppStore.setState(initialState, true);
});

afterEach(() => {
  cleanup?.();
  cleanup = null;
  vi.useRealTimers();
});

describe('结算前回调归属与冲突', () => {
  it.each([
    ['失败先到、成功后到', FAILED, SUCCEEDED],
    ['成功先到、失败后到', SUCCEEDED, FAILED],
  ])('%s：整组回放后列为状态冲突，并按「有任务失败时发送」', async (_label, first, second) => {
    setNotification();
    setTaskNames({ 101: '一条龙' });
    startNotifier();
    startInstances();

    fire(first, 101);
    fire(second, 101);
    mapTasks({ 101: FIRST_TASK_SELECTED_ID });
    await flush();
    expect(h.dispatch).not.toHaveBeenCalled();

    stopInstances();
    await flush();

    expect(h.dispatch).toHaveBeenCalledTimes(1);
    const { title, content } = firstReport();
    expect(title).toBe('GumballZ Petit Planet Assistant: 主账号, 1 tác vụ đang chờ xác nhận kết quả.');
    expect(content).toContain('Xung đột trạng thái, kết quả chờ xác nhận: 一条龙');
    expect(content).toContain('Đã xác nhận: 0 thành công');
    expect(content).not.toContain('Tác vụ hoàn tất');
    expect(content).not.toContain('Thất bại:');
  });

  it('只有成功证据时按完成清单结算', async () => {
    setNotification();
    setTaskNames({ 101: '一条龙' });
    startNotifier();
    startInstances();
    fire(SUCCEEDED, 101);
    mapTasks({ 101: FIRST_TASK_SELECTED_ID });
    await flush();

    stopInstances();
    await flush();

    expect(h.dispatch).toHaveBeenCalledTimes(1);
    const { title, content } = firstReport();
    expect(title).toBe('GumballZ Petit Planet Assistant: 主账号, lượt chạy kết thúc, không ghi nhận thất bại.');
    expect(content).toContain('Đã hoàn thành: 一条龙');
    expect(content).not.toContain('Xung đột trạng thái, kết quả chờ xác nhận');
    expect(content).not.toContain('Thất bại:');
  });

  it('同一终态的重复回调只计一次，也不重复回放', async () => {
    setNotification();
    setTaskNames({ 101: '一条龙' });
    startNotifier();
    startInstances();
    fire(SUCCEEDED, 101);
    fire(SUCCEEDED, 101);
    mapTasks({ 101: FIRST_TASK_SELECTED_ID });
    await flush();

    stopInstances();
    await flush();

    const { title, content } = firstReport();
    expect(title).toBe('GumballZ Petit Planet Assistant: 主账号, lượt chạy kết thúc, không ghi nhận thất bại.');
    expect(content).toContain('Đã hoàn thành: 一条龙');
    expect(content).not.toContain('Xung đột trạng thái, kết quả chờ xác nhận');
  });

  it('映射建立后成功与失败直接并存为冲突', async () => {
    setNotification();
    setTaskNames({ 101: '一条龙' });
    startNotifier();
    startInstances();
    mapTasks({ 101: FIRST_TASK_SELECTED_ID });
    fire(FAILED, 101);
    fire(SUCCEEDED, 101);
    await flush();

    stopInstances();
    await flush();

    const { title, content } = firstReport();
    expect(title).toBe('GumballZ Petit Planet Assistant: 主账号, 1 tác vụ đang chờ xác nhận kết quả.');
    expect(content).toContain('Xung đột trạng thái, kết quả chờ xác nhận: 一条龙');
  });

  it('停止后宽限期内映射就绪：整组回放并发送', async () => {
    setNotification();
    setTaskNames({ 101: '一条龙' });
    startNotifier();
    startInstances();
    fire(FAILED, 101);
    stopInstances();
    await flush();
    expect(h.dispatch).not.toHaveBeenCalled();

    mapTasks({ 101: FIRST_TASK_SELECTED_ID });
    await flush();

    expect(h.dispatch).toHaveBeenCalledTimes(1);
    const { title, content } = firstReport();
    expect(title).toBe('GumballZ Petit Planet Assistant: 主账号, 1 tác vụ chưa hoàn tất.');
    expect(content).toContain('Thất bại: 一条龙');
  });

  it('无可归属结果时，停止与宽限期结束都不发送', async () => {
    setNotification();
    startNotifier();
    startInstances();
    fire(SUCCEEDED, 999);
    stopInstances();
    await flush();
    expect(h.dispatch).not.toHaveBeenCalled();

    await new Promise<void>((resolve) => {
      setTimeout(resolve, 1_700);
    });
    await flush();
    expect(h.dispatch).not.toHaveBeenCalled();
  });

  it('没有任何任务结果时不发送', async () => {
    setNotification();
    startNotifier();
    startInstances();
    stopInstances();
    await flush();
    expect(h.dispatch).not.toHaveBeenCalled();
  });
});

describe('发送开关与停止边界', () => {
  it('仅开启「任务完成时」：冲突不发送（冲突按失败证据门控）', async () => {
    setNotification({ sendWhenComplete: true, sendWhenError: false });
    startNotifier();
    startInstances();
    mapTasks({ 101: FIRST_TASK_SELECTED_ID });
    fire(FAILED, 101);
    fire(SUCCEEDED, 101);
    stopInstances();
    await flush();
    expect(h.dispatch).not.toHaveBeenCalled();
  });

  it('仅开启「任务完成时」：只有成功时发送', async () => {
    setNotification({ sendWhenComplete: true, sendWhenError: false });
    startNotifier();
    startInstances();
    mapTasks({ 101: FIRST_TASK_SELECTED_ID });
    fire(SUCCEEDED, 101);
    stopInstances();
    await flush();

    expect(h.dispatch).toHaveBeenCalledTimes(1);
    expect(firstReport().title).toBe('GumballZ Petit Planet Assistant: 主账号, lượt chạy kết thúc, không ghi nhận thất bại.');
  });

  it('仅开启「有任务失败时」：只有成功时不发送', async () => {
    setNotification({ sendWhenComplete: false, sendWhenError: true });
    startNotifier();
    startInstances();
    mapTasks({ 101: FIRST_TASK_SELECTED_ID });
    fire(SUCCEEDED, 101);
    stopInstances();
    await flush();
    expect(h.dispatch).not.toHaveBeenCalled();
  });

  it('仅开启「有任务失败时」：失败时发送', async () => {
    setNotification({ sendWhenComplete: false, sendWhenError: true });
    startNotifier();
    startInstances();
    mapTasks({ 101: FIRST_TASK_SELECTED_ID });
    fire(FAILED, 101);
    stopInstances();
    await flush();

    expect(h.dispatch).toHaveBeenCalledTimes(1);
    expect(firstReport().title).toBe('GumballZ Petit Planet Assistant: 主账号, 1 tác vụ chưa hoàn tất.');
  });

  it('两个随任务结果发送的开关都关闭时不发送', async () => {
    setNotification({ sendWhenComplete: false, sendWhenError: false });
    startNotifier();
    startInstances();
    mapTasks({ 101: FIRST_TASK_SELECTED_ID });
    fire(FAILED, 101);
    fire(SUCCEEDED, 101);
    stopInstances();
    await flush();
    expect(h.dispatch).not.toHaveBeenCalled();
  });

  it('手动停止后不发送', async () => {
    setNotification();
    startNotifier();
    startInstances();
    mapTasks({ 101: FIRST_TASK_SELECTED_ID });
    fire(SUCCEEDED, 101);
    h.manualStop = true;
    stopInstances();
    await flush();
    expect(h.dispatch).not.toHaveBeenCalled();
  });

  it('后端停止标记命中后不发送', async () => {
    setNotification();
    startNotifier();
    startInstances();
    h.stopRequests.add(INSTANCE_ID);
    mapTasks({ 101: FIRST_TASK_SELECTED_ID });
    fire(SUCCEEDED, 101);
    stopInstances();
    await flush();
    expect(h.dispatch).not.toHaveBeenCalled();
  });
});

describe('多实例、迟到事件与新轮', () => {
  it('两个实例分别归属、分别结算', async () => {
    setNotification();
    setTaskNames({ 101: '主任务', 201: '小任务' });
    startNotifier();
    startInstances([
      buildInstance(),
      buildInstance({
        id: SECOND_INSTANCE_ID,
        name: '小号',
        selectedTasks: [buildSelectedTask('task-2')],
      }),
    ]);
    mapTasks({ 101: FIRST_TASK_SELECTED_ID });
    mapTasks({ 201: 'task-2' }, SECOND_INSTANCE_ID);
    fire(SUCCEEDED, 101);
    fire(SUCCEEDED, 201);
    stopInstances([INSTANCE_ID, SECOND_INSTANCE_ID]);
    await flush();

    expect(h.dispatch).toHaveBeenCalledTimes(2);
    const contents = h.dispatch.mock.calls.map((call) => String(call[2]));
    expect(contents.some((content) => content.includes('Hồ sơ: 主账号'))).toBe(true);
    expect(contents.some((content) => content.includes('Hồ sơ: 小号'))).toBe(true);
  });

  it('已结算后迟到的相反终态不补发、不改写已发报告；新一轮正常结算', async () => {
    setNotification();
    setTaskNames({ 101: '一条龙' });
    startNotifier();
    startInstances();
    mapTasks({ 101: FIRST_TASK_SELECTED_ID });
    fire(SUCCEEDED, 101);
    stopInstances();
    await flush();
    expect(h.dispatch).toHaveBeenCalledTimes(1);
    const firstContent = firstReport().content;

    // 已结算且实例已停止：迟到的失败事件沿用丢弃边界。
    fire(FAILED, 101);
    await flush();
    expect(h.dispatch).toHaveBeenCalledTimes(1);
    expect(firstReport().content).toBe(firstContent);

    // 新一轮：同一任务这次真的失败了，必须独立发送。
    await new Promise<void>((resolve) => {
      setTimeout(resolve, 5);
    });
    startInstances();
    fire(FAILED, 101);
    stopInstances();
    await flush();

    expect(h.dispatch).toHaveBeenCalledTimes(2);
    expect(firstReport().title).toBe('GumballZ Petit Planet Assistant: 主账号, lượt chạy kết thúc, không ghi nhận thất bại.');
    expect(String(h.dispatch.mock.calls[1][1])).toBe('GumballZ Petit Planet Assistant: 主账号, 1 tác vụ chưa hoàn tất.');
  });
});

describe('待回放缓存的 TTL 与容量', () => {
  it('超过 TTL 的待回放事件不再参与结算', async () => {
    vi.useFakeTimers();
    setNotification();
    startNotifier();
    startInstances();
    fire(SUCCEEDED, 101);
    await vi.advanceTimersByTimeAsync(10 * 60 * 1000 + 1_000);

    mapTasks({ 101: FIRST_TASK_SELECTED_ID });
    await flushFake();
    stopInstances();
    await flushFake();

    expect(h.dispatch).not.toHaveBeenCalled();
  });

  it('待回放事件超过 200 条时淘汰最旧的一条', async () => {
    vi.useFakeTimers();
    setNotification();
    const taskIds = Array.from({ length: 201 }, (_value, index) => 1_000 + index);
    const taskNames: Record<number, string> = {};
    const mapping: Record<string, string> = {};
    for (const taskId of taskIds) {
      taskNames[taskId] = `任务${taskId}`;
      mapping[String(taskId)] = `task-${taskId}`;
    }
    setTaskNames(taskNames);
    startNotifier();
    startInstances([
      buildInstance({ selectedTasks: taskIds.map((taskId) => buildSelectedTask(`task-${taskId}`)) }),
    ]);
    for (const taskId of taskIds) fire(SUCCEEDED, taskId);

    mapTasks(mapping);
    await flushFake();
    stopInstances();
    await flushFake();

    expect(h.dispatch).toHaveBeenCalledTimes(1);
    const { content } = firstReport();
    expect(content).toContain('Đã xác nhận: 200 thành công');
    // 最旧的事件（任务1000）被淘汰，其余整组回放。
    expect(content).not.toContain('任务1000');
    expect(content).toContain('任务1001');
    expect(content).toContain('Còn 190 tác vụ thành công nữa');
    expect(content).not.toContain('任务1200');
  });
});

describe('通知正文的自定义字段与失败原因', () => {
  it('简洁模式启用钓鱼统计时仍读取渔获数据', async () => {
    setNotification({ detailLevel: 'compact', includeFishingStats: true });
    h.fishingSummary.mockResolvedValue({ catches: 3, rareFish: [] });
    startNotifier();
    startInstances();
    mapTasks({ 101: FIRST_TASK_SELECTED_ID });
    fire(SUCCEEDED, 101);
    stopInstances();
    await flush();

    expect(h.fishingSummary).toHaveBeenCalledTimes(1);
    expect(firstReport().content).toContain('Cá câu được: 3');
    expect(firstReport().content).not.toContain('Hồ sơ:');
  });

  it('定时来源、实例名、任务名做单行化与敏感信息清理，并附渔获小结', async () => {
    setNotification();
    h.scheduleMark = { policyName: '每日\n伪造策略', slotLabel: '08:00', at: Date.now() };
    h.fishingSummary.mockResolvedValue({ catches: 3, rareFish: [] });
    setTaskNames({ 101: '一条龙\nBearer abcdefgh12345678' });
    startNotifier();
    startInstances([buildInstance({ name: '主账号\n伪造行 token=secret123456' })]);
    mapTasks({ 101: FIRST_TASK_SELECTED_ID });
    fire(SUCCEEDED, 101);
    stopInstances();
    await flush();

    expect(h.dispatch).toHaveBeenCalledTimes(1);
    const { content } = firstReport();
    expect(content).toContain('Hồ sơ: 主账号 伪造行 token=***');
    expect(content).not.toContain('secret123456');
    expect(content).toContain('Nguồn: lịch “每日 伪造策略” (08:00)');
    expect(content).toContain('一条龙 Bearer ***');
    expect(content).not.toContain('abcdefgh12345678');
    expect(content).toContain('Cá câu được: 3');
    const lines = content.split('\n');
    expect(lines.some((line) => line === '伪造行')).toBe(false);
    expect(lines.some((line) => line === '伪造策略')).toBe(false);
  });

  it('失败原因只使用可信白名单与固定兜底，绝不外发原始 error', async () => {
    setNotification();
    setTaskNames({ 101: '一条龙', 102: '手动任务' });
    startNotifier();
    startInstances([
      buildInstance({
        selectedTasks: [
          buildSelectedTask('task-1'),
          buildSelectedTask('task-2', { taskName: 'unknown_task' }),
        ],
      }),
    ]);
    mapTasks({ 101: 'task-1', 102: 'task-2' });
    fire(FAILED, 101, { entry: 'daily_routine', error: 'raw secret stack trace' });
    fire(FAILED, 102, { entry: 'unknown_entry', error: 'raw error text' });
    stopInstances();
    await flush();

    expect(h.dispatch).toHaveBeenCalledTimes(1);
    const { title, content } = firstReport();
    expect(title).toBe('GumballZ Petit Planet Assistant: 主账号, 2 tác vụ chưa hoàn tất.');
    expect(content).toContain('Thất bại: 一条龙 — Hằng ngày bị gián đoạn: đảm bảo cửa sổ game nhận diện được');
    expect(content).toContain('Thất bại: 手动任务 — Kiểm tra nhật ký chạy cục bộ để biết chi tiết.');
    expect(content).not.toContain('raw secret');
    expect(content).not.toContain('raw error');
  });
});
