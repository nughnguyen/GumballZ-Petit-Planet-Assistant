import { create } from 'zustand';
import { toast } from 'sonner';
import { useAppStore } from '@/stores/appStore';
import { normalizeAgentConfigs, type SelectedTask } from '@/types/interface';
import {
  connectPreferredController,
  requiresUnlockedWorkstation,
  resolvePreferredController,
} from '@/utils/controller';
import { computeResourcePaths } from '@/utils/resourcePath';
import { generateTaskPipelineOverride } from '@/utils/pipelineOverride';
import { buildPiEnvVars } from '@/utils/piEnv';
import { getInterfaceLangKey } from '@/i18n';
import { isTauri } from '@/utils/paths';
import { focusWindow } from '@/utils/windowUtils';
import { startGlobalCallbackListener, waitForCtrlResult, waitForResResult, waitForTaskResult } from '@/components/connection/callbackCache';
import { maaService } from './maaService';
import { dailyWindowReserved, reserveDailyWindow } from './explorationService';
import { stopInstanceTasks } from './taskStopService';

const INSTANCE_ID = 'maapetit-fishing';
type Status = 'idle' | 'starting' | 'fishing' | 'stopping';
export const useFishingStore = create<{ status: Status }>(() => ({ status: 'idle' }));

let pending: Promise<void> | null = null;
let cancellation: AbortController | null = null;

export function fishingBusy() {
  return pending !== null;
}

export function stopFishing() {
  if (!pending) return;
  useFishingStore.setState({ status: 'stopping' });
  cancellation?.abort();
}

/**
 * One fishing session at the current spot. It takes the window like a daily run,
 * so the assist features pause and resume by themselves afterwards.
 */
export function startFishing(): Promise<void> {
  if (pending) return pending;
  const abort = new AbortController();
  cancellation = abort;
  useFishingStore.setState({ status: 'starting' });
  pending = run(abort.signal).finally(() => {
    pending = null;
    cancellation = null;
    useFishingStore.setState({ status: 'idle' });
  });
  return pending;
}

async function run(signal: AbortSignal) {
  let release: (() => void) | undefined;
  let created = false;
  let submitted = false;
  const check = () => { if (signal.aborted) throw new Error('Câu cá đã dừng'); };
  try {
    if (!isTauri()) throw new Error('Hãy câu cá trong client desktop.');
    const state = useAppStore.getState();
    const busy = 'Hãy chờ nhiệm vụ hiện tại kết thúc rồi câu cá.';
    if (dailyWindowReserved() || state.instances.some((instance) => instance.isRunning)) throw new Error(busy);
    const pi = state.projectInterface;
    const activeInstance = state.instances.find((item) => item.id === state.activeInstanceId);
    const preferredName = state.activeInstanceId
      ? state.selectedController[state.activeInstanceId]
      : undefined;
    const controller = resolvePreferredController(
      pi?.controller ?? [],
      preferredName || activeInstance?.controllerName,
    );
    const resource = pi?.resource[0];
    if (!pi || !controller || !resource) throw new Error('Hãy tải tài nguyên dự án trước.');
    if (requiresUnlockedWorkstation(controller.type) && await maaService.isWorkstationLocked()) {
      throw new Error('Hãy mở khóa desktop rồi câu cá.');
    }
    check();
    release = await reserveDailyWindow();
    check();
    const backend = await maaService.getAllStates();
    if (!backend) throw new Error('Không thể đọc trạng thái nhiệm vụ.');
    if (Object.values(backend.instances).some((item) => item.isRunning)) throw new Error(busy);
    if (!state.maaInitialized) await maaService.init();
    await startGlobalCallbackListener();
    check();
    await maaService.createInstance(INSTANCE_ID);
    created = true;
    const connection = await connectPreferredController(controller, activeInstance?.savedDevice, {
      mode: state.hdrCaptureMode,
      brightness: state.hdrBrightness,
    });
    if (!connection) throw new Error('Hãy mở game trước.');
    const ctrlId = await maaService.connectController(INSTANCE_ID, connection.config);
    state.registerCtrlIdName(INSTANCE_ID, ctrlId, connection.deviceName, connection.targetType);
    if (await waitForCtrlResult(ctrlId) !== 'succeeded') throw new Error('Kết nối cửa sổ game thất bại.');
    check();
    const resources = await maaService.loadResource(INSTANCE_ID, computeResourcePaths(resource, controller, state.basePath));
    const loaded = await Promise.all(resources.map((value) => waitForResResult(value, 60000)));
    if (!resources.length || loaded.some((result) => result !== 'succeeded')) throw new Error('Tải tài nguyên câu cá thất bại.');
    check();
    const task: SelectedTask = { id: INSTANCE_ID, taskName: 'current_fishing', enabled: true, expanded: false, optionValues: {} };
    const definition = { ...pi, task: [...pi.task, { name: 'current_fishing', label: 'Câu cá tại vị trí hiện tại', entry: 'MaaPetit_Fishing' }] };
    const envs = buildPiEnvVars({ projectInterface: pi, controllerName: controller.name, resourceName: resource.name,
      language: state.language, maaVersion: state.maaVersion,
      translations: state.interfaceTranslations[getInterfaceLangKey(state.language)] });
    state.registerEntryTaskName('MaaPetit_Fishing', 'Câu cá tại vị trí hiện tại');
    submitted = true;
    const ids = await maaService.startTasks(INSTANCE_ID, [{ entry: 'MaaPetit_Fishing', task_name: 'current_fishing', selected_task_id: INSTANCE_ID,
      pipeline_override: generateTaskPipelineOverride(task, definition, controller.name, resource.name, state.globalOptionValues) }],
    normalizeAgentConfigs(pi.agent), state.basePath, state.tcpCompatMode, envs, { name: controller.name, type: controller.type });
    ids.forEach((value) => state.registerTaskIdName(value, 'Câu cá tại vị trí hiện tại'));
    if (ids.length !== 1) throw new Error('Gửi nhiệm vụ câu cá thất bại.');
    useFishingStore.setState({ status: 'fishing' });
    const outcome = await waitForTaskResult(ids[0], { signal });
    check();
    if (outcome !== 'succeeded') throw new Error('Câu cá chưa hoàn thành, hãy xem nhật ký.');
    toast.success('Câu cá hoàn thành');
  } catch (error) {
    if (!signal.aborted) toast.error(String(error instanceof Error ? error.message : error));
  } finally {
    try {
      if (submitted && !await stopInstanceTasks(INSTANCE_ID)) toast.error('Câu cá chưa dừng, hãy thử lại sau.');
      if (created) await maaService.destroyInstance(INSTANCE_ID);
    } catch (error) {
      toast.error(String(error instanceof Error ? error.message : error));
    }
    release?.();
    if (submitted) await focusWindow().catch(() => {});
  }
}
