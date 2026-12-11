import { useMemo, useState } from 'react';
import clsx from 'clsx';
import {
  CalendarDays,
  ChevronLeft,
  ChevronRight,
  Download,
  Filter,
  RefreshCw,
  Trash2,
} from 'lucide-react';
import { petitServerDayKey } from '@/stores/accountStateStore';
import {
  countFishMapByRarity,
  FISH_RARITY_META,
  formatFishSelectOption,
  getFishRarity,
  raritySortRank,
  type FishRarity,
} from '@/utils/fishRarity';
import { fishDisplayName } from '@/utils/fishNames';
import i18n from '@/i18n';
import {
  buildFishingStatsExportFilename,
  resolveClearAccountTarget,
  type FishingClearTarget,
} from '@/utils/fishingAccounts';
import {
  calcWeightedUnitPrice,
  estimateFishingProfit,
  formatDough,
  formatUnitDough,
  loadFishingProfitSettings,
  lookupFishPriceInfo,
  saveFishingProfitSettings,
  type FishingProfitSettings,
} from '@/utils/fishingProfit';
import { ConfirmDialog } from './ConfirmDialog';
import { FishingProfitCard } from './FishingProfitCard';
import { Segmented } from './ui/FeaturePage';

export type FishingMode = 'spot' | 'coastal' | 'bazaar_bridge' | 'assist';

export interface FishingModeBucket {
  sessions: number;
  completed: number;
  casts: number;
  catches: number;
  gold_catches: number;
  purple_catches?: number;
  gold_rarity_catches?: number;
  radiant_catches?: number;
  new_catches: number;
  unidentified_catches: number;
  eats: number;
  escaped: number;
  timeouts: number;
  duration_secs: number;
  last_run_at?: string | null;
}

export interface FishingHourlyBucket {
  catches: number;
  active_secs: number;
}

export interface FishingLastCatch {
  time: string;
  name: string;
  rarity?: string | null;
  radiant?: boolean;
  cast_no?: number;
}

export interface FishingSessionEntry {
  id: string;
  session_id: string;
  mode: FishingMode | string;
  started_at: string;
  updated_at?: string | null;
  ended_at?: string | null;
  duration_secs: number;
  status: 'running' | 'completed' | 'stopped' | 'interrupted' | string;
  stop_reason?: string;
  casts: number;
  catches: number;
  gold_catches: number;
  purple_catches?: number;
  gold_rarity_catches?: number;
  radiant_catches?: number;
  new_catches: number;
  unidentified_catches?: number;
  eats: number;
  escaped: number;
  timeouts: number;
  red_pauses?: number;
  record_harvest?: boolean;
  fish?: Record<string, number>;
  fish_rarity?: Record<string, string>;
  radiant_fish?: Record<string, number>;
  hourly?: Record<string, FishingHourlyBucket>;
  last_catch?: FishingLastCatch | null;
  meta?: Record<string, unknown>;
}

export interface FishingDaySummary {
  sessions?: number;
  completed_sessions?: number;
  casts?: number;
  catches?: number;
  gold_catches?: number;
  purple_catches?: number;
  gold_rarity_catches?: number;
  radiant_catches?: number;
  new_catches?: number;
  unidentified_catches?: number;
  eats?: number;
  escaped?: number;
  timeouts?: number;
  duration_secs?: number;
  by_mode?: Record<string, FishingModeBucket>;
}

export interface FishingDayDoc {
  summary?: FishingDaySummary;
  fish?: Record<string, number>;
  fish_rarity?: Record<string, string>;
  radiant_fish?: Record<string, number>;
  hourly?: Record<string, FishingHourlyBucket>;
  last_catch?: FishingLastCatch | null;
  sessions?: FishingSessionEntry[];
}

export interface FishingTotals {
  first_recorded_at?: string | null;
  active_days: number;
  total_sessions: number;
  completed_sessions: number;
  total_casts: number;
  total_catches: number;
  total_gold_catches: number;
  total_purple_catches?: number;
  total_gold_rarity_catches?: number;
  total_radiant_catches?: number;
  total_new_catches: number;
  total_unidentified_catches: number;
  total_eats: number;
  total_escaped: number;
  total_timeouts: number;
  total_duration_secs: number;
  best_catches_per_hour: number;
  fish?: Record<
    string,
    {
      count: number;
      last_caught_at?: string | null;
      rarity?: string | null;
      radiant_count?: number;
    }
  >;
  by_mode?: Record<string, FishingModeBucket>;
}

export function RadiantBadge({ count }: { count?: number }) {
  if (count !== undefined && count <= 0) return null;
  return (
    <span
      title={count && count > 1 ? `Cá thể rực rỡ ×${count}` : 'Cá thể rực rỡ'}
      className="mp-pill mp-pill-radiant shrink-0"
    >
      {count && count > 1 ? `Rực rỡ ×${count}` : 'Rực rỡ'}
    </span>
  );
}

export function FishRarityBadge({
  rarity,
  verbose = false,
}: {
  rarity: FishRarity;
  verbose?: boolean;
}) {
  if (rarity === 'normal') return null;
  const meta = FISH_RARITY_META[rarity];
  return (
    <span
      title={meta.label}
      className={clsx(
        'mp-pill shrink-0',
        rarity === 'gold' ? 'mp-pill-gold' : 'mp-pill-purple',
      )}
    >
      {verbose ? meta.label : meta.short}
    </span>
  );
}

export interface FishingStatsAccount {
  key: string;
  uid?: string | null;
  label: string;
  days_count: number;
  updated_at?: string | null;
}

export interface FishingStatsResponse {
  selected_key: string;
  accounts: FishingStatsAccount[];
  stats: {
    schema_version: number;
    scope: string;
    account_key: string;
    updated_at?: string | null;
    totals?: FishingTotals;
    days: Record<string, FishingDayDoc>;
  };
}

export const MODE_META: Record<
  FishingMode,
  { label: string; shortLabel: string; desc: string; tone: string }
> = {
  spot: {
    label: 'Câu cá tự động cố định điểm',
    shortLabel: 'Câu cố định điểm',
    desc: 'Quăng cần tại chỗ, có thể chọn điểm rơi ngắm bóng cá và kiểm soát dây theo vạch đỏ',
    tone: 'bg-sky-500/15 text-sky-700 dark:text-sky-300',
  },
  coastal: {
    label: 'Câu cá tự động tuần tra bờ biển',
    shortLabel: 'Tuần tra bờ biển',
    desc: 'Tự động tuần tra dọc bờ biển tìm bóng cá và ngắm quăng cần khép kín',
    tone: 'bg-accent/15 text-accent',
  },
  bazaar_bridge: {
    label: 'Câu cá vòng cầu chợ Biển Sao',
    shortLabel: 'Vòng cầu chợ',
    desc: 'Bốn điểm cầu vòm tự động tuần tra, tránh cướp cá và câu khép kín',
    tone: 'bg-purple-500/15 text-purple-700 dark:text-purple-300',
  },
  assist: {
    label: 'Hỗ trợ thường trú tự động nhấc cần',
    shortLabel: 'Nhấc cần thường trú',
    desc: 'Trong lúc quăng cần thủ công tự động phát hiện cắn câu, kiểm soát dây thu cần và ghi cá câu được',
    tone: 'bg-emerald-500/15 text-emerald-700 dark:text-emerald-300',
  },
};

export function formatDuration(seconds: number): string {
  const safe = Math.max(0, Math.round(seconds));
  if (safe < 60) return `${safe} giây`;
  const totalMinutes = Math.max(1, Math.round(safe / 60));
  const hours = Math.floor(totalMinutes / 60);
  const minutes = totalMinutes % 60;
  if (hours === 0) return `${minutes} phút`;
  if (minutes === 0) return `${hours} giờ`;
  return `${hours} giờ ${minutes} phút`;
}

export function formatTimeOnly(iso?: string | null): string {
  if (!iso) return '--:--:--';
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return iso.slice(11, 19) || iso;
  return date.toLocaleTimeString('zh-CN', { hour12: false });
}

export function formatDateTime(iso?: string | null): string {
  if (!iso) return 'Chưa có bản ghi';
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return iso;
  return date.toLocaleString('zh-CN', { hour12: false });
}

export function calcCatchesPerHour(catches: number, durationSecs: number): number {
  if (catches <= 0 || durationSecs < 30) return 0;
  return Number((catches / (durationSecs / 3600)).toFixed(1));
}

type ChartMetric = 'catches' | 'rare' | 'duration' | 'rate';
type ModeFilter = 'all' | FishingMode;

const WEEKDAYS = ['T2', 'T3', 'T4', 'T5', 'T6', 'T7', 'CN'];

function monthDaysList(monthKey: string): string[] {
  const [y, m] = monthKey.split('-').map(Number);
  if (!y || !m) return [];
  const total = new Date(Date.UTC(y, m, 0)).getUTCDate();
  return Array.from({ length: total }, (_, idx) => `${monthKey}-${String(idx + 1).padStart(2, '0')}`);
}

function shiftMonth(monthKey: string, delta: number): string {
  const [y, m] = monthKey.split('-').map(Number);
  const d = new Date(Date.UTC(y, (m || 1) - 1 + delta, 1));
  return d.toISOString().slice(0, 7);
}

function formatMonthLabel(monthKey: string): string {
  const [y, m] = monthKey.split('-').map(Number);
  return `Tháng ${m}/${y}`;
}

function formatCompactCount(val: number): string {
  if (val >= 10000) return `${(val / 10000).toFixed(1)}w`;
  return val.toLocaleString('vi-VN');
}

function dayRarityCounts(
  day: FishingDayDoc | undefined,
  knownRarity: Record<string, string>,
): { gold: number; purple: number } {
  if (!day) return { gold: 0, purple: 0 };
  const mergedHint = day.fish_rarity ? { ...knownRarity, ...day.fish_rarity } : knownRarity;
  const fromNames = countFishMapByRarity(day.fish, mergedHint);
  return {
    gold: Math.max(fromNames.gold, day.summary?.gold_rarity_catches ?? 0),
    purple: Math.max(fromNames.purple, day.summary?.purple_catches ?? 0),
  };
}

function dayMetricValue(
  day: FishingDayDoc | undefined,
  metric: ChartMetric,
  fishFilter: string,
  knownRarity: Record<string, string>,
): number {
  if (!day) return 0;
  if (fishFilter !== 'all' && metric === 'catches') {
    return day.fish?.[fishFilter] ?? 0;
  }
  const s = day.summary;
  if (!s) return 0;
  if (metric === 'catches') return s.catches ?? 0;
  if (metric === 'rare') {
    const rc = dayRarityCounts(day, knownRarity);
    return rc.gold + rc.purple;
  }
  if (metric === 'duration') return Math.round((s.duration_secs ?? 0) / 60);
  return calcCatchesPerHour(s.catches ?? 0, s.duration_secs ?? 0);
}

export function FishingReportPanel({
  data,
  expectedAccountKey,
  loading,
  error,
  onRefresh,
  onClear,
  clearing,
  monthKey: controlledMonthKey,
  onMonthKeyChange,
  selectedDay: controlledSelectedDay,
  onSelectedDayChange,
  hideToolbar = false,
  onNavigateFlows,
  onNavigateAssist,
  canOpenAssist = false,
  profitSettings: externalProfitSettings,
  onChangeProfitSettings: externalOnChangeProfitSettings,
}: {
  data: FishingStatsResponse | null;
  expectedAccountKey?: string;
  loading: boolean;
  error: string;
  onRefresh: () => void;
  onClear: (target: FishingClearTarget) => Promise<void>;
  clearing: boolean;
  monthKey?: string;
  onMonthKeyChange?: (next: string) => void;
  selectedDay?: string;
  onSelectedDayChange?: (next: string) => void;
  hideToolbar?: boolean;
  onNavigateFlows?: () => void;
  onNavigateAssist?: () => void;
  canOpenAssist?: boolean;
  profitSettings?: FishingProfitSettings;
  onChangeProfitSettings?: (next: FishingProfitSettings) => void;
}) {
  const todayKey = petitServerDayKey();
  const daysMap = data?.stats?.days ?? {};
  const availableDayKeys = useMemo(() => Object.keys(daysMap).sort(), [daysMap]);

  const [internalMonthKey, setInternalMonthKey] = useState<string>(() => todayKey.slice(0, 7));
  const [internalSelectedDay, setInternalSelectedDay] = useState<string>(todayKey);
  const monthKey = controlledMonthKey ?? internalMonthKey;
  const setMonthKey = (next: string | ((prev: string) => string)) => {
    const resolved = typeof next === 'function' ? next(monthKey) : next;
    if (onMonthKeyChange) onMonthKeyChange(resolved);
    else setInternalMonthKey(resolved);
  };
  const selectedDay = controlledSelectedDay ?? internalSelectedDay;
  const setSelectedDay = (next: string) => {
    if (onSelectedDayChange) onSelectedDayChange(next);
    else setInternalSelectedDay(next);
  };
  const [leftView, setLeftView] = useState<'calendar' | 'trend'>('calendar');
  const [metric, setMetric] = useState<ChartMetric>('catches');
  const [fishFilter, setFishFilter] = useState<string>('all');
  const [modeFilter, setModeFilter] = useState<ModeFilter>('all');
  const [profitScope, setProfitScope] = useState<'day' | 'month'>('day');
  const [hoverDay, setHoverDay] = useState<string | null>(null);
  const [pendingClearTarget, setPendingClearTarget] = useState<FishingClearTarget | null>(null);
  const [localProfitSettings, setLocalProfitSettings] = useState<FishingProfitSettings>(() =>
    loadFishingProfitSettings(),
  );
  const profitSettings = externalProfitSettings ?? localProfitSettings;
  const handleChangeProfitSettings = (next: FishingProfitSettings) => {
    if (externalOnChangeProfitSettings) {
      externalOnChangeProfitSettings(next);
    } else {
      setLocalProfitSettings(next);
      saveFishingProfitSettings(next);
    }
  };

  const monthDays = useMemo(() => monthDaysList(monthKey), [monthKey]);
  const leadingEmptyCells = useMemo(() => {
    if (!monthDays.length) return 0;
    const [y, m] = monthKey.split('-').map(Number);
    const weekday = new Date(Date.UTC(y, m - 1, 1)).getUTCDay();
    return (weekday + 6) % 7;
  }, [monthDays.length, monthKey]);

  const knownFishRarity = useMemo(() => {
    const map: Record<string, string> = {};
    for (const [name, info] of Object.entries(data?.stats?.totals?.fish ?? {})) {
      if (info?.rarity === 'gold' || info?.rarity === 'purple') {
        map[name] = info.rarity;
      }
    }
    for (const dayDoc of Object.values(daysMap)) {
      for (const [name, r] of Object.entries(dayDoc.fish_rarity ?? {})) {
        if (r === 'gold' || (r === 'purple' && map[name] !== 'gold')) {
          map[name] = r;
        }
      }
    }
    return map;
  }, [data?.stats?.totals?.fish, daysMap]);

  const availableSpecies = useMemo(() => {
    const totals = new Map<string, number>();
    for (const dayDoc of Object.values(daysMap)) {
      for (const [name, qty] of Object.entries(dayDoc.fish ?? {})) {
        if (qty > 0) totals.set(name, (totals.get(name) ?? 0) + qty);
      }
    }
    return [...totals.entries()].sort((a, b) => {
      const ra = raritySortRank(getFishRarity(a[0], knownFishRarity[a[0]]));
      const rb = raritySortRank(getFishRarity(b[0], knownFishRarity[b[0]]));
      if (ra !== rb) return ra - rb;
      return b[1] - a[1] || a[0].localeCompare(b[0], 'zh-CN');
    });
  }, [daysMap, knownFishRarity]);

  const monthTotals = useMemo(() => {
    let casts = 0;
    let catches = 0;
    let gold = 0;
    let goldQuality = 0;
    let purpleQuality = 0;
    let radiant = 0;
    let newCatches = 0;
    let eats = 0;
    let escaped = 0;
    let timeouts = 0;
    let durationSecs = 0;
    let activeDays = 0;
    let filteredFishTotal = 0;
    const monthFish = new Map<string, number>();

    for (const day of monthDays) {
      const doc = daysMap[day];
      if (!doc) continue;
      const s = doc.summary ?? {};
      const rc = dayRarityCounts(doc, knownFishRarity);
      if ((s.sessions ?? doc.sessions?.length ?? 0) > 0) activeDays += 1;
      casts += s.casts ?? 0;
      catches += s.catches ?? 0;
      gold += s.gold_catches ?? 0;
      goldQuality += rc.gold;
      purpleQuality += rc.purple;
      radiant += s.radiant_catches ?? 0;
      newCatches += s.new_catches ?? 0;
      eats += s.eats ?? 0;
      escaped += s.escaped ?? 0;
      timeouts += s.timeouts ?? 0;
      durationSecs += s.duration_secs ?? 0;
      if (fishFilter !== 'all') {
        filteredFishTotal += doc.fish?.[fishFilter] ?? 0;
      }
      for (const [fname, qty] of Object.entries(doc.fish ?? {})) {
        if (qty > 0) monthFish.set(fname, (monthFish.get(fname) ?? 0) + qty);
      }
    }
    const topSpecies = [...monthFish.entries()].sort(
      (a, b) => b[1] - a[1] || a[0].localeCompare(b[0], 'zh-CN'),
    )[0];

    return {
      casts,
      catches,
      gold,
      goldQuality,
      purpleQuality,
      radiant,
      newCatches,
      eats,
      escaped,
      timeouts,
      durationSecs,
      activeDays,
      filteredFishTotal,
      topSpecies,
      catchRate: casts > 0 ? Math.round((catches / casts) * 100) : 0,
      goldRate: catches > 0 ? Math.round((gold / catches) * 100) : 0,
      cph: calcCatchesPerHour(catches, durationSecs),
    };
  }, [daysMap, fishFilter, knownFishRarity, monthDays]);

  const selectedDoc = daysMap[selectedDay];

  const chartPeak = useMemo(() => {
    let maxVal = 1;
    for (const day of monthDays) {
      const v = dayMetricValue(daysMap[day], metric, fishFilter, knownFishRarity);
      if (v > maxVal) maxVal = v;
    }
    return maxVal;
  }, [daysMap, fishFilter, knownFishRarity, metric, monthDays]);

  const calendarPeak = useMemo(() => {
    let maxVal = 1;
    for (const day of monthDays) {
      const doc = daysMap[day];
      const v =
        fishFilter !== 'all' ? (doc?.fish?.[fishFilter] ?? 0) : (doc?.summary?.catches ?? 0);
      if (v > maxVal) maxVal = v;
    }
    return maxVal;
  }, [daysMap, fishFilter, monthDays]);

  const selectedDayRarityMap = useMemo(
    () => (selectedDoc?.fish_rarity ? { ...knownFishRarity, ...selectedDoc.fish_rarity } : knownFishRarity),
    [knownFishRarity, selectedDoc?.fish_rarity],
  );

  const selectedDayRarityCounts = useMemo(
    () => dayRarityCounts(selectedDoc, knownFishRarity),
    [knownFishRarity, selectedDoc],
  );

  const selectedDayFish = useMemo(() => {
    const entries = Object.entries(selectedDoc?.fish ?? {}).filter(([, qty]) => qty > 0);
    return entries.sort((a, b) => {
      const ra = raritySortRank(getFishRarity(a[0], selectedDayRarityMap[a[0]]));
      const rb = raritySortRank(getFishRarity(b[0], selectedDayRarityMap[b[0]]));
      if (ra !== rb) return ra - rb;
      return b[1] - a[1] || a[0].localeCompare(b[0], 'zh-CN');
    });
  }, [selectedDoc?.fish, selectedDayRarityMap]);

  const filteredSessions = useMemo(() => {
    const raw = [...(selectedDoc?.sessions ?? [])].reverse();
    return raw.filter((session) => {
      if (modeFilter !== 'all' && session.mode !== modeFilter) return false;
      if (fishFilter !== 'all' && !(session.fish && (session.fish[fishFilter] ?? 0) > 0)) {
        return false;
      }
      return true;
    });
  }, [fishFilter, modeFilter, selectedDoc?.sessions]);

  const monthProfitEstimate = useMemo(() => {
    const fishMap: Record<string, number> = {};
    const radiantMap: Record<string, number> = {};
    let unidentified = 0;
    let durationSecs = 0;

    for (const day of monthDays) {
      const doc = daysMap[day];
      if (!doc) continue;
      durationSecs += doc.summary?.duration_secs ?? 0;
      if (fishFilter === 'all') {
        unidentified += doc.summary?.unidentified_catches ?? 0;
        for (const [name, qty] of Object.entries(doc.fish ?? {})) {
          if (qty > 0) fishMap[name] = (fishMap[name] ?? 0) + qty;
        }
        for (const [name, qty] of Object.entries(doc.radiant_fish ?? {})) {
          if (qty > 0) radiantMap[name] = (radiantMap[name] ?? 0) + qty;
        }
      } else {
        const qty = doc.fish?.[fishFilter] ?? 0;
        if (qty > 0) fishMap[fishFilter] = (fishMap[fishFilter] ?? 0) + qty;
        const rQty = doc.radiant_fish?.[fishFilter] ?? 0;
        if (rQty > 0) radiantMap[fishFilter] = (radiantMap[fishFilter] ?? 0) + rQty;
      }
    }

    return estimateFishingProfit(
      {
        fish: fishMap,
        fishRarity: knownFishRarity,
        radiantFish: radiantMap,
        unidentifiedCatches: unidentified,
        durationSecs: fishFilter === 'all' ? durationSecs : 0,
      },
      profitSettings,
    );
  }, [daysMap, fishFilter, knownFishRarity, monthDays, profitSettings]);

  const selectedDayProfitEstimate = useMemo(() => {
    if (modeFilter === 'all' && fishFilter === 'all') {
      return estimateFishingProfit(
        {
          fish: selectedDoc?.fish,
          fishRarity: selectedDayRarityMap,
          radiantFish: selectedDoc?.radiant_fish,
          unidentifiedCatches: selectedDoc?.summary?.unidentified_catches,
          durationSecs: selectedDoc?.summary?.duration_secs,
        },
        profitSettings,
      );
    }

    const fishMap: Record<string, number> = {};
    const radiantMap: Record<string, number> = {};
    let unidentified = 0;
    let durationSecs = 0;

    for (const session of filteredSessions) {
      durationSecs += session.duration_secs ?? 0;
      if (fishFilter === 'all') {
        unidentified += session.unidentified_catches ?? 0;
        for (const [name, qty] of Object.entries(session.fish ?? {})) {
          if (qty > 0) fishMap[name] = (fishMap[name] ?? 0) + qty;
        }
        for (const [name, qty] of Object.entries(session.radiant_fish ?? {})) {
          if (qty > 0) radiantMap[name] = (radiantMap[name] ?? 0) + qty;
        }
      } else {
        const qty = session.fish?.[fishFilter] ?? 0;
        if (qty > 0) fishMap[fishFilter] = (fishMap[fishFilter] ?? 0) + qty;
        const rQty = session.radiant_fish?.[fishFilter] ?? 0;
        if (rQty > 0) radiantMap[fishFilter] = (radiantMap[fishFilter] ?? 0) + rQty;
      }
    }

    return estimateFishingProfit(
      {
        fish: fishMap,
        fishRarity: selectedDayRarityMap,
        radiantFish: radiantMap,
        unidentifiedCatches: unidentified,
        durationSecs: fishFilter === 'all' ? durationSecs : 0,
      },
      profitSettings,
    );
  }, [
    filteredSessions,
    fishFilter,
    modeFilter,
    profitSettings,
    selectedDayRarityMap,
    selectedDoc,
  ]);

  const activeProfitEstimate =
    profitScope === 'day' ? selectedDayProfitEstimate : monthProfitEstimate;
  const activeProfitFilterHint = useMemo(() => {
    const parts: string[] = [];
    if (profitScope === 'day' && modeFilter !== 'all') {
      parts.push(`Chế độ: ${MODE_META[modeFilter].label}`);
    }
    if (fishFilter !== 'all') {
      parts.push(`Loài cá: ${fishDisplayName(fishFilter, i18n.language)}`);
    }
    return parts.length > 0 ? `Đã thống kê theo lọc hiện tại (${parts.join(' · ')})` : undefined;
  }, [fishFilter, modeFilter, profitScope]);

  const activeHoverDay = hoverDay ?? selectedDay;
  const activeHoverVal = dayMetricValue(daysMap[activeHoverDay], metric, fishFilter, knownFishRarity);
  const activeHoverRarity = dayRarityCounts(daysMap[activeHoverDay], knownFishRarity);

  const clearTarget = useMemo(
    () => resolveClearAccountTarget(data, expectedAccountKey),
    [data, expectedAccountKey],
  );

  const handleExportJson = () => {
    if (!data?.stats || !clearTarget) return;
    const blob = new Blob([JSON.stringify(data.stats, null, 2)], {
      type: 'application/json;charset=utf-8',
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = buildFishingStatsExportFilename(clearTarget.key, todayKey);
    a.click();
    URL.revokeObjectURL(url);
  };

  const latestRecordedDay = availableDayKeys[availableDayKeys.length - 1];
  const hasAnyStats = availableDayKeys.length > 0;
  const trendSummary = useMemo(() => {
    const vals = monthDays
      .map((day) => ({ day, val: dayMetricValue(daysMap[day], metric, fishFilter, knownFishRarity) }))
      .filter((item) => item.val > 0);
    if (!vals.length) return null;
    const sum = vals.reduce((acc, item) => acc + item.val, 0);
    const peak = vals.reduce((best, item) => (item.val > best.val ? item : best), vals[0]);
    return { avg: Math.round((sum / vals.length) * 10) / 10, peak };
  }, [monthDays, daysMap, metric, fishFilter, knownFishRarity]);

  return (
    <div className="flex flex-col gap-4 shrink-0 lg:min-h-0 lg:flex-1">
      {/* 独立嵌入模式下的控制con（桌面端统计页已上提至统一 56px 顶栏，不重复渲染） */}
      {!hideToolbar && (
        <div className="flex flex-wrap items-center gap-2 rounded-[8px] border border-border bg-bg-elevated px-4 py-3">
          <div className="flex items-center gap-2">
            <CalendarDays className="h-4 w-4 text-accent" />
            <span className="text-sm font-semibold text-text-primary">Báo cáo cá câu được</span>
            <span className="hidden text-xs text-text-muted sm:inline">
              Tổng hợp hiệu suất câu cá và sản lượng loài cá theo ngày game (làm mới 06:00)
            </span>
          </div>
          <div className="ml-auto flex flex-wrap items-center gap-2">
            <div className="inline-flex items-center rounded-[8px] border border-border bg-bg-canvas">
              <button
                type="button"
                onClick={() => setMonthKey((prev) => shiftMonth(prev, -1))}
                aria-label="Tháng trước"
                className="rounded-l-[8px] p-1.5 text-text-secondary hover:bg-bg-hover"
              >
                <ChevronLeft className="h-3.5 w-3.5" />
              </button>
              <span className="min-w-24 px-2 text-center text-xs font-medium tabular-nums text-text-primary">
                {formatMonthLabel(monthKey)}
              </span>
              <button
                type="button"
                onClick={() => setMonthKey((prev) => shiftMonth(prev, 1))}
                aria-label="Tháng sau"
                className="rounded-r-[8px] p-1.5 text-text-secondary hover:bg-bg-hover"
              >
                <ChevronRight className="h-3.5 w-3.5" />
              </button>
            </div>
            <button
              type="button"
              onClick={() => {
                setMonthKey(todayKey.slice(0, 7));
                setSelectedDay(todayKey);
              }}
              className="mp-btn mp-btn-sm"
            >
              Hôm nay
            </button>
            {latestRecordedDay && latestRecordedDay !== selectedDay && (
              <button
                type="button"
                onClick={() => {
                  setMonthKey(latestRecordedDay.slice(0, 7));
                  setSelectedDay(latestRecordedDay);
                }}
                className="mp-btn mp-btn-sm"
              >
                Bản ghi gần nhất
              </button>
            )}
            <button
              type="button"
              onClick={handleExportJson}
              disabled={loading || !availableDayKeys.length || !clearTarget}
              title="Xuất JSON thống kê câu cá cục bộ"
              className="mp-btn mp-btn-sm"
            >
              <Download className="h-3.5 w-3.5" />
              <span>Xuất</span>
            </button>
            <button
              type="button"
              onClick={() => {
                if (clearTarget) setPendingClearTarget(clearTarget);
              }}
              disabled={clearing || loading || !availableDayKeys.length || !clearTarget}
              title="Xóa thống kê câu cá cục bộ"
              className="mp-btn mp-btn-sm mp-btn-ghost text-error"
            >
              <Trash2 className="h-3.5 w-3.5" />
              <span>Xóa</span>
            </button>
            <button
              type="button"
              onClick={onRefresh}
              disabled={loading}
              className="mp-btn mp-btn-sm"
            >
              <RefreshCw className={clsx('h-3.5 w-3.5', loading && 'animate-spin')} />
              <span>Làm mới</span>
            </button>
          </div>
        </div>
      )}

      {error && (
        <div className="rounded-[8px] border border-warning/30 bg-warning/10 px-4 py-3 text-xs text-warning">
          Đọc thống kê cá câu được thất bại: {error}
        </div>
      )}

      {/* 本月核心指标卡片（4 张白卡，#107 焕彩为 0 常驻） */}
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4 shrink-0">
        <div className="mp-card p-4 flex flex-col gap-2">
          <span className="text-xs font-medium text-text-muted">Cá câu được tháng này</span>
          <div className="text-2xl font-bold leading-7 tabular-nums text-text-primary flex items-baseline gap-1">
            <span>{monthTotals.catches.toLocaleString('vi-VN')}</span>
            <span className="text-[13px] font-medium text-text-secondary">con</span>
          </div>
          <div className="flex flex-wrap items-center gap-x-1.5 text-xs text-text-muted tabular-nums">
            <span className="font-semibold text-[#b45309] dark:text-amber-300">
              Vàng {monthTotals.goldQuality.toLocaleString('vi-VN')}
            </span>
            <span>·</span>
            <span className="font-semibold text-[#7c3aed] dark:text-purple-300">
              Tím {monthTotals.purpleQuality.toLocaleString('vi-VN')}
            </span>
            <span>·</span>
            <span className="font-semibold text-[#c026d3] dark:text-fuchsia-300">
              Rực rỡ {monthTotals.radiant.toLocaleString('vi-VN')}
            </span>
            {monthTotals.gold > 0 && (
              <>
                <span>·</span>
                <span>Viền vàng {monthTotals.gold}</span>
              </>
            )}
            {monthTotals.newCatches > 0 && (
              <>
                <span>·</span>
                <span>Sổ tay mới {monthTotals.newCatches}</span>
              </>
            )}
          </div>
        </div>

        <div className="mp-card p-3 sm:p-4 flex flex-col gap-2">
          <span className="text-xs font-medium text-text-muted">Thời lượng và hiệu suất câu cá tháng này</span>
          <div className="text-lg sm:text-2xl font-bold leading-6 sm:leading-7 tabular-nums text-text-primary">
            {formatDuration(monthTotals.durationSecs)}
          </div>
          <div className="text-xs text-text-muted tabular-nums">
            {monthTotals.cph > 0
              ? `Trung bình ${monthTotals.cph} con/giờ · hoạt động ${monthTotals.activeDays} ngày`
              : `Tháng này hoạt động ${monthTotals.activeDays} ngày · ăn mồi ${monthTotals.eats} lần`}
          </div>
        </div>

        <div className="mp-card p-4 flex flex-col gap-2">
          <span className="text-xs font-medium text-text-muted">Quăng cần và tỉ lệ thành công tháng này</span>
          <div className="text-2xl font-bold leading-7 tabular-nums text-text-primary flex items-baseline gap-1">
            <span>{monthTotals.casts > 0 ? `${monthTotals.catchRate}%` : '0%'}</span>
            <span className="text-[13px] font-medium text-text-secondary">
              {monthTotals.casts.toLocaleString('vi-VN')} cần
            </span>
          </div>
          <div className="text-xs text-text-muted tabular-nums">
            {monthTotals.casts > 0
              ? `Sổng cá ${monthTotals.escaped} · quá thời gian ${monthTotals.timeouts}`
              : 'Tháng này chưa có bản ghi quăng cần'}
          </div>
        </div>

        <div className="mp-card p-4 flex flex-col gap-2">
          <span className="text-xs font-medium text-text-muted">
            {fishFilter === 'all' ? 'Loài cá tần suất cao tháng này' : `Tháng này «${fishDisplayName(fishFilter, i18n.language)}»`}
          </span>
          <div className="text-xl font-bold leading-7 tabular-nums text-text-primary truncate">
            {fishFilter === 'all' ? (
              monthTotals.topSpecies ? (
                <span className="inline-flex items-center gap-1.5 min-w-0">
                  <span className="truncate">{monthTotals.topSpecies[0]}</span>
                  <span className="text-[13px] font-medium text-text-secondary shrink-0">
                    {monthTotals.topSpecies[1]} con
                  </span>
                </span>
              ) : (
                <span className="text-base font-medium text-text-muted">Chưa nhận diện</span>
              )
            ) : (
              <span className="inline-flex items-center gap-1.5">
                <span>{monthTotals.filteredFishTotal.toLocaleString('vi-VN')}</span>
                <span className="text-[13px] font-medium text-text-secondary">con</span>
              </span>
            )}
          </div>
          <div className="text-xs text-text-muted tabular-nums">
            {fishFilter === 'all'
              ? `Đã nhận diện tích lũy ${availableSpecies.length} loài cá`
              : 'Nhấp nhãn loài cá bên dưới để chuyển hoặc hủy lọc bất cứ lúc nào'}
          </div>
        </div>
      </div>

      {/* 空态：无任何本地记录时显示第八章虚线白框 + 快捷跳转 */}
      {!loading && !hasAnyStats ? (
        <section className="flex-1 min-h-56 rounded-[8px] border border-dashed border-border-strong bg-bg-elevated flex flex-col items-center justify-center text-center gap-3 p-8">
          <h2 className="text-base font-bold text-text-primary">Chưa có bản ghi thống kê câu cá</h2>
          <p className="text-[13px] leading-5 text-text-muted max-w-[440px]">
            Sau khi chạy câu cố định điểm, tuần tra bờ biển, vòng cầu chợ hoặc nhấc cần tự động thường trú, nơi đây sẽ tự tích lũy báo cáo ngày, sản lượng tím/vàng và rực rỡ, cùng xếp hạng loài cá toàn chu kỳ.
          </p>
          <div className="flex flex-wrap items-center justify-center gap-2 pt-1">
            {onNavigateFlows && (
              <button type="button" onClick={onNavigateFlows} className="mp-btn mp-btn-sm mp-btn-primary">
                Đến cấu hình luồng tự động để cấu hình nhiệm vụ câu cá
              </button>
            )}
            {canOpenAssist && onNavigateAssist && (
              <button type="button" onClick={onNavigateAssist} className="mp-btn mp-btn-sm">
                Mở hỗ trợ thường trú
              </button>
            )}
          </div>
        </section>
      ) : (
        <>
          {/* 收益估算卡片（当日 / 本月切换） */}
          <FishingProfitCard
            title={
              profitScope === 'day'
                ? `${selectedDay} · Ước tính thu nhập`
                : `${formatMonthLabel(monthKey)} · Ước tính thu nhập`
            }
            subtitle={activeProfitFilterHint}
            headerAside={
              <Segmented
                label="Chu kỳ thống kê thu nhập"
                value={profitScope}
                onChange={setProfitScope}
                options={
                  [
                    ['day', 'Ngày đó'],
                    ['month', 'Tháng này'],
                  ] as const
                }
              />
            }
            estimate={activeProfitEstimate}
            settings={profitSettings}
            onChangeSettings={handleChangeProfitSettings}
            emptyHint={
              profitScope === 'day'
                ? `${selectedDay} chưa có loài cá đã nhận diện có thể định giá, câu được và nhận diện tên cá sẽ tự ước tính thu nhập bán thẳng và canh cá thời vụ.`
                : `${formatMonthLabel(monthKey)} chưa có loài cá đã nhận diện có thể định giá.`
            }
          />

          {/* 第八章 stats-02 / stats-02b：440px 左卡（Lịch tháng|Xu hướng切换）+ 1fr 右卡（当日渔获明细）主从一屏联动 */}
          <div className="grid grid-cols-1 gap-4 lg:grid-cols-[440px_minmax(0,1fr)] shrink-0 lg:flex-1 lg:min-h-[420px]">
          {/* 左卡：Lịch tháng / Xu hướng视图 */}
          <section className="mp-card flex flex-col lg:min-h-0">
            <div className="mp-card-head">
              <div className="flex items-center gap-2 min-w-0">
                <h2 className="mp-card-title truncate">{formatMonthLabel(monthKey)} cá câu được mỗi ngày</h2>
                <span className="hidden sm:inline text-xs text-text-muted shrink-0">
                  {leftView === 'calendar' ? 'Nhấp ngày xem chi tiết' : 'Nhấp cột xem chi tiết'}
                </span>
              </div>
              <div className="mp-segmented shrink-0">
                <button
                  type="button"
                  onClick={() => setLeftView('calendar')}
                  className={clsx('mp-seg-item', leftView === 'calendar' && 'active')}
                >
                  Lịch tháng
                </button>
                <button
                  type="button"
                  onClick={() => setLeftView('trend')}
                  className={clsx('mp-seg-item', leftView === 'trend' && 'active')}
                >
                  Xu hướng
                </button>
              </div>
            </div>

            {leftView === 'calendar' ? (
              <div className="p-4 flex flex-col gap-2 flex-1">
                <div className="grid grid-cols-7 gap-1 text-center text-xs font-medium text-text-muted">
                  {WEEKDAYS.map((wd) => (
                    <div key={wd} className="py-1">
                      {wd}
                    </div>
                  ))}
                </div>
                <div className="grid grid-cols-7 gap-1.5">
                  {Array.from({ length: leadingEmptyCells }).map((_, idx) => (
                    <div key={`pad-${idx}`} className="h-[52px] rounded-[4px] bg-bg-canvas/50" />
                  ))}
                  {monthDays.map((day) => {
                    const dayNum = Number(day.slice(8, 10));
                    const doc = daysMap[day];
                    const s = doc?.summary;
                    const filteredQty = fishFilter !== 'all' ? (doc?.fish?.[fishFilter] ?? 0) : 0;
                    const intensityRaw = fishFilter !== 'all' ? filteredQty : (s?.catches ?? 0);
                    const hasActivity =
                      fishFilter !== 'all'
                        ? filteredQty > 0
                        : (s?.sessions ?? doc?.sessions?.length ?? 0) > 0;
                    const ratio = intensityRaw > 0 ? Math.min(1, intensityRaw / calendarPeak) : 0;
                    const isSelected = day === selectedDay;
                    const isToday = day === todayKey;
                    const rc = dayRarityCounts(doc, knownFishRarity);
                    const hasGoldFish = rc.gold > 0;
                    const hasPurpleFish = rc.purple > 0;
                    const hasRadiantFish = (s?.radiant_catches ?? 0) > 0;
                    const hasGoldShadow = (s?.gold_catches ?? 0) > 0;
                    return (
                      <button
                        key={day}
                        type="button"
                        onClick={() => setSelectedDay(day)}
                        className={clsx(
                          'relative flex h-[52px] flex-col justify-between rounded-[4px] border p-1 sm:p-1.5 text-left transition-all overflow-hidden',
                          isSelected
                            ? 'border-accent bg-[var(--mp-accent-soft)] ring-1 ring-accent'
                            : hasActivity
                              ? 'border-border bg-bg-canvas hover:border-accent/50'
                              : 'border-border/50 bg-bg-canvas/40 text-text-muted hover:bg-bg-hover/40',
                        )}
                        style={
                          !isSelected && ratio > 0
                            ? {
                                backgroundColor: `color-mix(in srgb, var(--color-accent) ${Math.round(8 + ratio * 18)}%, transparent)`,
                              }
                            : undefined
                        }
                      >
                        <div className="flex items-center justify-between gap-0.5 min-w-0">
                          <span
                            className={clsx(
                              'text-xs font-semibold tabular-nums leading-none shrink-0',
                              isToday ? 'text-accent' : 'text-text-primary',
                            )}
                          >
                            {dayNum}
                          </span>
                          {(hasGoldFish || hasPurpleFish || hasRadiantFish || hasGoldShadow) && (
                            <span className="inline-flex items-center gap-0.5 shrink-0">
                              {hasRadiantFish && (
                                <span
                                  className="h-1 w-1 sm:h-1.5 sm:w-1.5 rounded-full bg-fuchsia-500"
                                  title={`Cá thể rực rỡ ngày đó ${s!.radiant_catches} con`}
                                />
                              )}
                              {(hasGoldFish || hasGoldShadow) && (
                                <span
                                  className="h-1 w-1 sm:h-1.5 sm:w-1.5 rounded-full bg-amber-500"
                                  title={
                                    hasGoldFish
                                      ? `Phẩm chất vàng ngày đó ${rc.gold} con${hasGoldShadow ? ` · bóng cá viền vàng ${s!.gold_catches} con` : ''}`
                                      : `Bóng cá viền vàng ngày đó ${s!.gold_catches} con`
                                  }
                                />
                              )}
                              {hasPurpleFish && (
                                <span
                                  className="h-1 w-1 sm:h-1.5 sm:w-1.5 rounded-full bg-purple-500"
                                  title={`Phẩm chất tím ngày đó ${rc.purple} con`}
                                />
                              )}
                            </span>
                          )}
                        </div>
                        <div className="truncate text-xs font-medium tabular-nums text-text-secondary leading-none">
                          {fishFilter !== 'all'
                            ? filteredQty > 0
                              ? `×${formatCompactCount(filteredQty)}`
                              : ''
                            : (s?.catches ?? 0) > 0
                              ? formatCompactCount(s!.catches!)
                              : hasActivity
                                ? '·'
                                : ''}
                        </div>
                      </button>
                    );
                  })}
                </div>
              </div>
            ) : (
              <div className="p-4 flex flex-col gap-3 flex-1 justify-between">
                <div className="flex items-center justify-between gap-2 flex-wrap">
                  <Segmented
                    label="Chỉ số biểu đồ"
                    value={metric}
                    onChange={setMetric}
                    options={
                      [
                        ['catches', 'Cá câu được'],
                        ['rare', 'Tím/vàng'],
                        ['duration', 'Thời lượng'],
                        ['rate', 'Hiệu suất'],
                      ] as const
                    }
                  />
                  <span className="text-xs tabular-nums text-text-secondary">
                    {activeHoverDay.slice(5)} ·{' '}
                    <strong className="text-text-primary font-semibold">
                      {metric === 'catches' && `${activeHoverVal.toLocaleString('vi-VN')} con`}
                      {metric === 'rare' &&
                        `${activeHoverVal.toLocaleString('vi-VN')} con${activeHoverVal > 0 ? ` (vàng ${activeHoverRarity.gold} · tím ${activeHoverRarity.purple})` : ''}`}
                      {metric === 'duration' && `${activeHoverVal.toLocaleString('vi-VN')} phút`}
                      {metric === 'rate' && `${activeHoverVal} con/giờ`}
                    </strong>
                  </span>
                </div>

                <div className="flex flex-col flex-1 justify-end gap-2">
                  <div
                    className="flex h-52 items-end gap-1 border-b border-border pt-4"
                    onMouseLeave={() => setHoverDay(null)}
                  >
                    {monthDays.map((day) => {
                      const val = dayMetricValue(daysMap[day], metric, fishFilter, knownFishRarity);
                      const heightPct = val > 0 ? Math.max(4, Math.round((val / chartPeak) * 100)) : 0;
                      const isSelected = day === selectedDay;
                      const isHovered = day === hoverDay;
                      return (
                        <button
                          key={day}
                          type="button"
                          onMouseEnter={() => setHoverDay(day)}
                          onClick={() => setSelectedDay(day)}
                          title={`${day}：${val.toLocaleString('vi-VN')}`}
                          className="group flex h-full min-w-0 flex-1 flex-col justify-end"
                        >
                          <div
                            className={clsx(
                              'w-full rounded-t-[4px] transition-all',
                              metric === 'rare'
                                ? isSelected
                                  ? 'bg-purple-500'
                                  : isHovered
                                    ? 'bg-purple-500/80'
                                    : val > 0
                                      ? 'bg-purple-500/50 group-hover:bg-purple-500/75'
                                      : 'bg-border/35'
                                : isSelected
                                  ? 'bg-accent'
                                  : isHovered
                                    ? 'bg-accent/80'
                                    : val > 0
                                      ? 'bg-accent/45 group-hover:bg-accent/70'
                                      : 'bg-border/35',
                            )}
                            style={{ height: val > 0 ? `${heightPct}%` : '2px' }}
                          />
                        </button>
                      );
                    })}
                  </div>
                  <div className="flex gap-1 text-xs tabular-nums text-text-muted">
                    {monthDays.map((day, idx) => {
                      const dayNum = idx + 1;
                      const show = dayNum === 1 || dayNum % 5 === 0 || dayNum === monthDays.length;
                      return (
                        <span key={day} className="min-w-0 flex-1 text-center">
                          {show ? dayNum : ''}
                        </span>
                      );
                    })}
                  </div>
                </div>

                {trendSummary && (
                  <div className="pt-3 border-t border-border flex items-center justify-between text-xs text-text-secondary tabular-nums">
                    <span>
                      Trung bình ngày hoạt động <strong className="text-text-primary">{trendSummary.avg}</strong>
                    </span>
                    <span>
                      Đỉnh <strong className="text-text-primary">{trendSummary.peak.val}</strong>（
                      {trendSummary.peak.day.slice(5)}）
                    </span>
                  </div>
                )}
              </div>
            )}
          </section>

          {/* 右卡：选中日渔获明细与流水 */}
          <section className="mp-card flex flex-col min-h-0">
            <div className="mp-card-head flex-wrap">
              <h2 className="mp-card-title">{selectedDay} · Chi tiết cá câu được</h2>
              <div className="mp-segmented w-full sm:w-auto max-w-full overflow-x-auto [scrollbar-width:none] [&::-webkit-scrollbar]:hidden !gap-0.5 sm:!gap-[2px]">
                {(
                  [
                    ['all', 'Tất cả'],
                    ['coastal', 'Tuần tra bờ biển'],
                    ['bazaar_bridge', 'Vòng cầu chợ'],
                    ['spot', 'Câu cố định điểm'],
                    ['assist', 'Nhấc cần thường trú'],
                  ] as const
                ).map(([key, label]) => (
                  <button
                    key={key}
                    type="button"
                    onClick={() => setModeFilter(key)}
                    className={clsx(
                      'mp-seg-item flex-1 sm:flex-none !px-1.5 sm:!px-2.5',
                      modeFilter === key && 'active',
                    )}
                  >
                    {label}
                  </button>
                ))}
              </div>
            </div>

            <div className="p-4 flex-1 min-h-0 overflow-y-auto space-y-4">
              {/* 鱼种筛选栏 */}
              {availableSpecies.length > 0 && (
                <div className="flex flex-wrap items-center gap-2">
                  <div className="inline-flex items-center gap-1.5 text-xs text-text-secondary">
                    <Filter className="h-3.5 w-3.5 text-text-muted" />
                    <select
                      aria-label="Lọc theo loài cá"
                      value={fishFilter}
                      onChange={(event) => {
                        const val = event.target.value;
                        setFishFilter(val);
                        if (val !== 'all') setMetric('catches');
                      }}
                      className="max-w-52 h-8 rounded-[8px] border border-border-strong bg-bg-elevated px-2.5 text-xs text-text-primary outline-none focus:border-accent"
                    >
                      <option value="all">Mọi loài cá</option>
                      {availableSpecies.map(([name, total]) => (
                        <option key={name} value={name}>
                          {formatFishSelectOption(name, total, knownFishRarity[name], i18n.language)}
                        </option>
                      ))}
                    </select>
                  </div>
                  {fishFilter !== 'all' && (
                    <button
                      type="button"
                      onClick={() => setFishFilter('all')}
                      className="mp-btn mp-btn-sm mp-btn-ghost"
                    >
                      Xóa lọc loài cá
                    </button>
                  )}
                </div>
              )}

              {/* 当日鱼种标签墙 */}
              {(selectedDayFish.length > 0 || (selectedDoc?.summary?.unidentified_catches ?? 0) > 0) && (
                <div className="space-y-2">
                  <div className="flex flex-wrap items-center justify-between gap-2 text-xs font-bold text-text-secondary">
                    <span>Tổng hợp loài cá câu được ngày đó</span>
                    {(selectedDayRarityCounts.gold > 0 ||
                      selectedDayRarityCounts.purple > 0 ||
                      (selectedDoc?.summary?.radiant_catches ?? 0) > 0) && (
                      <div className="flex items-center gap-1.5 tabular-nums">
                        {(selectedDoc?.summary?.radiant_catches ?? 0) > 0 && (
                          <span className="mp-pill mp-pill-radiant">
                            Rực rỡ {selectedDoc!.summary!.radiant_catches!.toLocaleString('vi-VN')} con
                          </span>
                        )}
                        {selectedDayRarityCounts.gold > 0 && (
                          <span className="mp-pill mp-pill-gold">
                            Vàng {selectedDayRarityCounts.gold.toLocaleString('vi-VN')} con
                          </span>
                        )}
                        {selectedDayRarityCounts.purple > 0 && (
                          <span className="mp-pill mp-pill-purple">
                            Tím {selectedDayRarityCounts.purple.toLocaleString('vi-VN')} con
                          </span>
                        )}
                      </div>
                    )}
                  </div>
                  <div className="flex flex-wrap gap-2">
                    {selectedDayFish.map(([name, qty]) => {
                      const active = fishFilter === name;
                      const rarity = getFishRarity(name, selectedDayRarityMap[name]);
                      const priceInfo = lookupFishPriceInfo(name, selectedDayRarityMap[name]);
                      const unitWeighted = priceInfo
                        ? calcWeightedUnitPrice(priceInfo.sellPrices, profitSettings.starWeights)
                        : null;
                      const chipTitle = priceInfo && unitWeighted !== null
                        ? `${fishDisplayName(name, i18n.language)} · đơn giá trọng số khoảng ${formatUnitDough(unitWeighted)} Tiền vụn (1★${priceInfo.sellPrices[0]} / 2★${priceInfo.sellPrices[1]} / 3★${priceInfo.sellPrices[2]}) · ×${qty} khoảng ${formatDough(unitWeighted * qty)} Tiền vụn`
                        : undefined;
                      return (
                        <button
                          key={name}
                          type="button"
                          title={chipTitle}
                          onClick={() => {
                            const next = active ? 'all' : name;
                            setFishFilter(next);
                            if (next !== 'all') setMetric('catches');
                          }}
                          className={clsx(
                            'inline-flex h-7 items-center gap-1.5 rounded-[4px] border px-2 text-xs font-medium tabular-nums transition-colors',
                            rarity === 'gold'
                              ? clsx(
                                  'border-[#f59e0b] bg-[#fef3c7] text-[#92400e] dark:border-amber-400/40 dark:bg-amber-500/15 dark:text-amber-200',
                                  active && 'ring-2 ring-accent ring-offset-1 ring-offset-bg-elevated font-semibold',
                                )
                              : rarity === 'purple'
                                ? clsx(
                                    'border-[#a855f7] bg-[#f3e8ff] text-[#6b21a8] dark:border-purple-400/40 dark:bg-purple-500/18 dark:text-purple-200',
                                    active && 'ring-2 ring-accent ring-offset-1 ring-offset-bg-elevated font-semibold',
                                  )
                                : active
                                  ? 'border-accent bg-[var(--mp-accent-soft)] text-accent font-semibold'
                                  : 'border-border bg-bg-canvas text-text-primary hover:border-accent/50',
                          )}
                        >
                          <span>{fishDisplayName(name, i18n.language)}</span>
                          <RadiantBadge count={selectedDoc?.radiant_fish?.[name] ?? 0} />
                          <strong className="font-semibold">×{qty.toLocaleString('vi-VN')}</strong>
                        </button>
                      );
                    })}
                    {(selectedDoc?.summary?.unidentified_catches ?? 0) > 0 && (
                      <span className="inline-flex h-7 items-center gap-1 rounded-[4px] border border-dashed border-border bg-bg-canvas px-2 text-xs tabular-nums text-text-muted">
                        <span>Tên chưa nhận diện</span>
                        <span>×{selectedDoc!.summary!.unidentified_catches}</span>
                      </span>
                    )}
                  </div>
                </div>
              )}

              {/* 当日单次钓鱼会话流水 */}
              <div className="space-y-2">
                <div className="flex items-center justify-between text-xs font-bold text-text-secondary">
                  <span>Bản ghi câu cá từng lần</span>
                  <span className="font-normal text-text-muted tabular-nums">
                    {filteredSessions.length} buổi
                  </span>
                </div>

                {loading && !data ? (
                  <div className="py-10 text-center text-xs text-text-muted">Đang tải thống kê cá câu được…</div>
                ) : filteredSessions.length === 0 ? (
                  <div className="rounded-[8px] border border-dashed border-border bg-bg-canvas px-4 py-8 text-center text-xs text-text-muted">
                    <p>
                      {selectedDoc?.sessions?.length
                        ? 'Trong điều kiện lọc hiện tại không có phiên câu cá khớp, hãy chuyển lọc chế độ hoặc loài cá.'
                        : `${selectedDay} chưa có bản ghi câu cá. Sau khi chạy câu cố định điểm, tuần tra bờ biển, vòng cầu chợ hoặc nhấc cần tự động thường trú sẽ ghi vào đây theo thời gian thực.`}
                    </p>
                  </div>
                ) : (
                  <div className="space-y-2">
                    {filteredSessions.map((session) => {
                      const modeInfo = MODE_META[session.mode as FishingMode] ?? {
                        label: session.mode,
                        shortLabel: session.mode,
                        desc: '',
                        tone: 'bg-bg-tertiary text-text-secondary',
                      };
                      const sessionRarityMap = session.fish_rarity
                        ? { ...selectedDayRarityMap, ...session.fish_rarity }
                        : selectedDayRarityMap;
                      const sessionRarityCounts = countFishMapByRarity(session.fish, sessionRarityMap);
                      const sessionGoldQuality = Math.max(
                        sessionRarityCounts.gold,
                        session.gold_rarity_catches ?? 0,
                      );
                      const sessionPurpleQuality = Math.max(
                        sessionRarityCounts.purple,
                        session.purple_catches ?? 0,
                      );
                      const sessionFish = Object.entries(session.fish ?? {})
                        .filter(([, qty]) => qty > 0)
                        .sort((a, b) => {
                          const ra = raritySortRank(getFishRarity(a[0], sessionRarityMap[a[0]]));
                          const rb = raritySortRank(getFishRarity(b[0], sessionRarityMap[b[0]]));
                          if (ra !== rb) return ra - rb;
                          return b[1] - a[1] || a[0].localeCompare(b[0], 'zh-CN');
                        });
                      const cph = calcCatchesPerHour(session.catches, session.duration_secs);
                      const sessionProfit = estimateFishingProfit(
                        {
                          fish: session.fish,
                          fishRarity: sessionRarityMap,
                          radiantFish: session.radiant_fish,
                          unidentifiedCatches: session.unidentified_catches,
                          durationSecs: session.duration_secs,
                        },
                        profitSettings,
                      );
                      return (
                        <div
                          key={session.id}
                          className="rounded-[8px] border border-border bg-bg-canvas p-3 space-y-2 tabular-nums"
                        >
                          <div className="flex flex-wrap items-center gap-2 text-[13px]">
                            <span className="font-mono text-xs text-text-muted">
                              {formatTimeOnly(session.started_at)}
                              {session.ended_at ? ` – ${formatTimeOnly(session.ended_at)}` : ' – đang tiến hành'}
                            </span>
                            <span className="mp-pill mp-pill-accent">{modeInfo.shortLabel}</span>
                            <span className="font-semibold text-text-primary">
                              Câu được {session.catches} con
                              {session.casts > 0 && session.mode !== 'assist'
                                ? ` / quăng cần ${session.casts} lần`
                                : session.mode === 'assist' && session.casts > 0
                                  ? ` / nhấc cần ${session.casts} lần`
                                  : ''}
                            </span>
                            {session.status === 'running' && (
                              <span className="mp-pill mp-pill-ok">
                                <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-success" />
                                Đang tiến hành
                              </span>
                            )}
                            {session.status === 'stopped' && (
                              <span className="mp-pill mp-pill-neutral">
                                {session.stop_reason || 'Dừng thủ công'}
                              </span>
                            )}
                            {session.status === 'interrupted' && (
                              <span className="mp-pill mp-pill-warn">
                                {session.stop_reason || 'Gián đoạn bất thường'}
                              </span>
                            )}
                            {session.status === 'completed' && session.stop_reason && (
                              <span className="mp-pill mp-pill-neutral">{session.stop_reason}</span>
                            )}
                          </div>
                          <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-text-secondary">
                            <span>Thời lượng {formatDuration(session.duration_secs)}</span>
                            {cph > 0 && <span>Hiệu suất {cph} con/giờ</span>}
                            {sessionProfit.pricedCount > 0 && (
                              <span
                                className="font-semibold text-text-primary"
                                title={`Bán thẳng cá tươi khoảng ${formatDough(sessionProfit.directWeighted)} Tiền vụn (1★–3★ ${formatDough(sessionProfit.directMin)}~${formatDough(sessionProfit.directMax)}); phương án canh cá thời vụ khoảng ${formatDough(sessionProfit.soupStrategyWeighted)} Tiền vụn (nấu được ${sessionProfit.soupPotCount} nồi)`}
                              >
                                Ước khoảng {formatDough(sessionProfit.directWeighted)} Tiền vụn
                                {sessionProfit.soupNetGainWeighted > 0
                                  ? `(nấu canh ${formatDough(sessionProfit.soupStrategyWeighted)})`
                                  : ''}
                              </span>
                            )}
                            {sessionGoldQuality > 0 && (
                              <span className="font-semibold text-[#b45309] dark:text-amber-300">
                                Vàng {sessionGoldQuality} con
                              </span>
                            )}
                            {sessionPurpleQuality > 0 && (
                              <span className="font-semibold text-[#7c3aed] dark:text-purple-300">
                                Tím {sessionPurpleQuality} con
                              </span>
                            )}
                            {(session.radiant_catches ?? 0) > 0 && (
                              <span className="font-semibold text-[#c026d3] dark:text-fuchsia-300">
                                Rực rỡ {session.radiant_catches} con
                              </span>
                            )}
                            {session.gold_catches > 0 && (
                              <span>Viền vàng {session.gold_catches} con</span>
                            )}
                            {session.new_catches > 0 && (
                              <span className="text-accent">Sổ tay mới {session.new_catches} lần</span>
                            )}
                            {session.eats > 0 && <span>Ăn mồi {session.eats} lần</span>}
                            {session.escaped > 0 && <span>Sổng cá {session.escaped} lần</span>}
                            {session.timeouts > 0 && <span>Quá thời gian {session.timeouts} lần</span>}
                            {session.record_harvest === false && (
                              <span className="text-text-muted">(chưa bật nhận diện tên cá)</span>
                            )}
                          </div>
                          {(sessionFish.length > 0 || (session.unidentified_catches ?? 0) > 0) && (
                            <div className="flex flex-wrap items-center gap-1.5">
                              {sessionFish.map(([name, qty]) => {
                                const rarity = getFishRarity(name, sessionRarityMap[name]);
                                return (
                                  <button
                                    key={name}
                                    type="button"
                                    onClick={() => {
                                      setFishFilter(name);
                                      setMetric('catches');
                                    }}
                                    className={clsx(
                                      'inline-flex h-6 items-center gap-1 rounded-[4px] border px-2 text-xs font-medium tabular-nums transition-colors',
                                      rarity === 'gold'
                                        ? 'border-[#f59e0b] bg-[#fef3c7] text-[#92400e] dark:border-amber-400/40 dark:bg-amber-500/15 dark:text-amber-200'
                                        : rarity === 'purple'
                                          ? 'border-[#a855f7] bg-[#f3e8ff] text-[#6b21a8] dark:border-purple-400/40 dark:bg-purple-500/18 dark:text-purple-200'
                                          : 'border-border bg-bg-elevated text-text-secondary hover:border-accent/45 hover:text-text-primary',
                                    )}
                                  >
                                    <span>{fishDisplayName(name, i18n.language)}</span>
                                    <RadiantBadge count={session.radiant_fish?.[name] ?? 0} />
                                    <strong className="font-semibold">×{qty.toLocaleString('vi-VN')}</strong>
                                  </button>
                                );
                              })}
                              {(session.unidentified_catches ?? 0) > 0 && (
                                <span className="inline-flex h-6 items-center rounded-[4px] border border-dashed border-border bg-bg-elevated px-2 text-xs tabular-nums text-text-muted">
                                  Chưa nhận diện ×{session.unidentified_catches}
                                </span>
                              )}
                            </div>
                          )}
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>

              <p className="text-xs leading-5 text-text-muted">
                Giải thích cách tính: chia theo ngày game 06:00 hằng ngày của Petit Planet, thống nhất ghi tiến độ cá câu được theo thời gian thực của câu cố định điểm, tuần tra bờ biển, vòng cầu chợ Biển Sao và nhấc cần tự động hỗ trợ thường trú; phiên treo máy dài câu tới đâu lưu tới đó, dừng thủ công giữa chừng hoặc thoát bất thường đều giữ bản ghi đã câu.
              </p>
            </div>
          </section>
          </div>
        </>
      )}

      <ConfirmDialog
        open={pendingClearTarget !== null}
        title="Xóa thống kê câu cá cục bộ"
        message={
          pendingClearTarget?.isScoped && pendingClearTarget.label
            ? `Chắc chắn xóa bản ghi thống kê câu cá cục bộ của «${pendingClearTarget.label}»? Không ảnh hưởng bản ghi tài khoản khác, thao tác này không thể hoàn tác, nên nhấp «Xuất» sao lưu trước.`
            : 'Chắc chắn xóa mọi bản ghi thống kê câu cá cục bộ? Thao tác này không thể hoàn tác, nên nhấp «Xuất» sao lưu trước.'
        }
        confirmText="Xác nhận xóa"
        cancelText="Hủy"
        destructive
        onConfirm={() => {
          const target = pendingClearTarget;
          setPendingClearTarget(null);
          if (target) {
            void onClear(target);
          }
        }}
        onCancel={() => setPendingClearTarget(null)}
      />
    </div>
  );
}
