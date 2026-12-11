import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { invoke } from '@tauri-apps/api/core';
import { listen } from '@tauri-apps/api/event';
import clsx from 'clsx';
import { toast } from 'sonner';
import {
  ArrowLeft,
  Calendar,
  ChevronLeft,
  ChevronRight,
  Download,
  MoreHorizontal,
  RefreshCw,
  Search,
  Trash2,
  User,
} from 'lucide-react';
import { useAppStore } from '@/stores/appStore';
import { petitServerDayKey } from '@/stores/accountStateStore';
import { useIsMobile } from '@/hooks/useIsMobile';
import { useOptionalShell } from '@/components/shell/ShellContext';
import { MobileNavTrigger } from '@/components/shell/MobileNavTrigger';
import { MobileSheet } from '@/components/shell/MobileSheet';
import { useExplorationStore } from '@/services/explorationService';
import { apiGet, apiPost } from '@/utils/backendApi';
import { isTauri } from '@/utils/paths';
import {
  calcCatchesPerHour,
  FishingReportPanel,
  formatDateTime,
  formatDuration,
  MODE_META,
  RadiantBadge,
  type FishingMode,
  type FishingStatsResponse,
} from './FishingReportPanel';
import {
  countFishMapByRarity,
  getFishRarity,
  raritySortRank,
  type FishRarity,
} from '@/utils/fishRarity';
import { fishDisplayName } from '@/utils/fishNames';
import {
  buildFishingStatsApiPath,
  buildFishingStatsExportFilename,
  formatFishingAccountOption,
  resolveClearAccountTarget,
  resolvePreferredAccountKey,
  sortFishingAccounts,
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

const MODE_ORDER: readonly FishingMode[] = ['coastal', 'bazaar_bridge', 'spot', 'assist'];
type SpeciesRarityFilter = 'all' | 'rare' | 'gold' | 'purple' | 'radiant';

function companionDays(firstIso?: string | null, activeDaysCount = 0): number {
  if (!firstIso) return activeDaysCount;
  const start = new Date(firstIso);
  if (Number.isNaN(start.getTime())) return activeDaysCount;
  const diffDays = Math.floor((Date.now() - start.getTime()) / (24 * 3600 * 1000)) + 1;
  return Math.max(1, activeDaysCount, diffDays);
}

export function TaskStatsPage({ onClose }: { onClose: () => void }) {
  const shell = useOptionalShell();
  const isDesktopShell = Boolean(shell);
  const tauriRuntime = isTauri();
  const todayKey = petitServerDayKey();
  const anyTaskRunning = useAppStore((state) => state.instances.some((inst) => inst.isRunning));
  const assistRunning = useExplorationStore((state) => state.enabled && state.status === 'running');
  const liveActive = anyTaskRunning || assistRunning;

  const [activeTab, setActiveTab] = useState<'daily' | 'overview'>('daily');
  const [monthKey, setMonthKey] = useState<string>(() => todayKey.slice(0, 7));
  const [selectedDay, setSelectedDay] = useState<string>(todayKey);
  const [pendingClearTarget, setPendingClearTarget] = useState<FishingClearTarget | null>(null);
  const [data, setData] = useState<FishingStatsResponse | null>(null);
  const [selectedAccountKey, setSelectedAccountKey] = useState<string | null>(null);
  const selectedAccountKeyRef = useRef<string | null>(null);
  const requestSeqRef = useRef(0);
  const [loading, setLoading] = useState(true);
  const [clearing, setClearing] = useState(false);
  const [error, setError] = useState('');
  const [speciesQuery, setSpeciesQuery] = useState('');
  const [speciesSort, setSpeciesSort] = useState<'count' | 'rarity' | 'recent'>('count');
  const [speciesRarityFilter, setSpeciesRarityFilter] = useState<SpeciesRarityFilter>('all');
  const { t, i18n } = useTranslation();
  const isMobile = useIsMobile();
  const [mobileMoreOpen, setMobileMoreOpen] = useState(false);

  useEffect(() => {
    if (!isMobile && mobileMoreOpen) {
      setMobileMoreOpen(false);
    }
  }, [isMobile, mobileMoreOpen]);

  const [profitSettings, setProfitSettings] = useState<FishingProfitSettings>(() =>
    loadFishingProfitSettings(),
  );
  const handleChangeProfitSettings = useCallback((next: FishingProfitSettings) => {
    setProfitSettings(next);
    saveFishingProfitSettings(next);
  }, []);

  const fetchStatsByKey = useCallback(async (accountKey: string | null) => {
    return isTauri()
      ? await invoke<FishingStatsResponse>('get_fishing_stats', { accountKey })
      : await apiGet<FishingStatsResponse>(buildFishingStatsApiPath('/fishing-stats', accountKey));
  }, []);

  const foregroundLoadSeqRef = useRef(0);

  const loadStats = useCallback(
    async (silent = false, targetAccountKey?: string | null) => {
      const seq = ++requestSeqRef.current;
      const fgSeq = silent ? foregroundLoadSeqRef.current : ++foregroundLoadSeqRef.current;
      if (!silent) setLoading(true);
      try {
        const requestedKey =
          targetAccountKey !== undefined ? targetAccountKey : selectedAccountKeyRef.current;
        let res = await fetchStatsByKey(requestedKey);
        if (seq !== requestSeqRef.current) return;
        const preferredKey = resolvePreferredAccountKey(
          res.accounts ?? [],
          requestedKey,
          res.selected_key,
        );
        if (preferredKey !== res.selected_key) {
          res = await fetchStatsByKey(preferredKey);
          if (seq !== requestSeqRef.current) return;
        }
        selectedAccountKeyRef.current = res.selected_key;
        setSelectedAccountKey(res.selected_key);
        setData(res);
        setError('');
      } catch (err) {
        if (seq !== requestSeqRef.current) return;
        setError(String(err));
      } finally {
        if (seq === requestSeqRef.current || (!silent && fgSeq === foregroundLoadSeqRef.current)) {
          setLoading(false);
        }
      }
    },
    [fetchStatsByKey],
  );

  const handleAccountChange = useCallback(
    (nextKey: string) => {
      setPendingClearTarget(null);
      selectedAccountKeyRef.current = nextKey;
      setSelectedAccountKey(nextKey);
      void loadStats(false, nextKey);
    },
    [loadStats],
  );

  const handleClear = useCallback(async (target: FishingClearTarget) => {
    const seq = ++requestSeqRef.current;
    setClearing(true);
    try {
      const res = isTauri()
        ? await invoke<FishingStatsResponse>('clear_fishing_stats', {
            accountKey: target.key,
          })
        : await apiPost<FishingStatsResponse>(
            buildFishingStatsApiPath('/fishing-stats/clear', target.key),
            {},
          );
      if (seq === requestSeqRef.current) {
        selectedAccountKeyRef.current = res.selected_key;
        setSelectedAccountKey(res.selected_key);
        setData(res);
        setError('');
      }
      toast.success(
        target.label && target.isScoped
          ? `Đã xóa thống kê câu cá cục bộ của «${target.label}»`
          : 'Đã xóa thống kê câu cá cục bộ',
      );
    } catch (err) {
      toast.error(`Xóa thất bại: ${String(err)}`);
    } finally {
      if (seq === requestSeqRef.current) {
        setLoading(false);
      }
      setClearing(false);
    }
  }, []);

  useEffect(() => {
    void loadStats();
    if (!isTauri()) return;
    let disposed = false;
    let dispose: (() => void) | undefined;
    void listen('fishing-stats-changed', () => {
      if (!disposed) void loadStats(true);
    }).then((fn) => {
      if (disposed) {
        fn();
      } else {
        dispose = fn;
      }
    });
    return () => {
      disposed = true;
      dispose?.();
    };
  }, [loadStats]);

  // 钓鱼任务或常驻辅助运行中时每 5 秒轻量Làm mới一次，Thời gian thực展示最新渔获
  useEffect(() => {
    if (!liveActive) return;
    const timer = window.setInterval(() => {
      void loadStats(true);
    }, 5000);
    return () => window.clearInterval(timer);
  }, [liveActive, loadStats]);

  const totals = data?.stats?.totals;
  const totalCatches = totals?.total_catches ?? 0;
  const totalCasts = totals?.total_casts ?? 0;
  const totalGold = totals?.total_gold_catches ?? 0;
  const totalRadiant = totals?.total_radiant_catches ?? 0;
  const totalNew = totals?.total_new_catches ?? 0;
  const totalDuration = totals?.total_duration_secs ?? 0;
  const totalSessions = totals?.total_sessions ?? 0;
  const activeDays = totals?.active_days ?? 0;
  const bestCph = totals?.best_catches_per_hour ?? 0;
  const avgCph = calcCatchesPerHour(totalCatches, totalDuration);
  const catchRate = totalCasts > 0 ? Math.round((totalCatches / totalCasts) * 100) : 0;
  const goldRate = totalCatches > 0 ? Math.round((totalGold / totalCatches) * 100) : 0;
  const daysWithUser = companionDays(totals?.first_recorded_at, activeDays);

  const allSpeciesRows = useMemo(() => {
    return Object.entries(totals?.fish ?? {}).map(([name, info]) => ({
      name,
      count: info.count ?? 0,
      radiantCount: info.radiant_count ?? 0,
      lastCaughtAt: info.last_caught_at ?? null,
      rarity: getFishRarity(name, info.rarity) as FishRarity,
    }));
  }, [totals?.fish]);

  const raritySummary = useMemo(() => {
    let goldCount = 0;
    let purpleCount = 0;
    let goldSpecies = 0;
    let purpleSpecies = 0;
    for (const item of allSpeciesRows) {
      if (item.rarity === 'gold') {
        goldCount += item.count;
        goldSpecies += 1;
      } else if (item.rarity === 'purple') {
        purpleCount += item.count;
        purpleSpecies += 1;
      }
    }
    return {
      goldCount: Math.max(goldCount, totals?.total_gold_rarity_catches ?? 0),
      purpleCount: Math.max(purpleCount, totals?.total_purple_catches ?? 0),
      goldSpecies,
      purpleSpecies,
    };
  }, [allSpeciesRows, totals?.total_gold_rarity_catches, totals?.total_purple_catches]);

  const speciesRows = useMemo(() => {
    const query = speciesQuery.trim().toLowerCase();
    const filtered = allSpeciesRows.filter((item) => {
      if (speciesRarityFilter === 'rare' && item.rarity === 'normal') return false;
      if (speciesRarityFilter === 'gold' && item.rarity !== 'gold') return false;
      if (speciesRarityFilter === 'purple' && item.rarity !== 'purple') return false;
      if (speciesRarityFilter === 'radiant' && item.radiantCount <= 0) return false;
      if (query && !item.name.toLowerCase().includes(query)) return false;
      return true;
    });
    return filtered.sort((a, b) => {
      if (speciesSort === 'rarity') {
        const ra = raritySortRank(a.rarity);
        const rb = raritySortRank(b.rarity);
        if (ra !== rb) return ra - rb;
      } else if (speciesSort === 'recent') {
        const ta = a.lastCaughtAt ?? '';
        const tb = b.lastCaughtAt ?? '';
        if (tb !== ta) return tb.localeCompare(ta);
      }
      return b.count - a.count || a.name.localeCompare(b.name, 'zh-CN');
    });
  }, [allSpeciesRows, speciesQuery, speciesRarityFilter, speciesSort]);

  const namedTotal = useMemo(
    () => Object.values(totals?.fish ?? {}).reduce((sum, item) => sum + (item.count ?? 0), 0),
    [totals?.fish],
  );

  const overviewProfitEstimate = useMemo(() => {
    const fishMap: Record<string, number> = {};
    const rarityMap: Record<string, string> = {};
    const radiantMap: Record<string, number> = {};
    for (const [name, info] of Object.entries(totals?.fish ?? {})) {
      if ((info.count ?? 0) > 0) fishMap[name] = info.count;
      if (info.rarity) rarityMap[name] = info.rarity;
      if ((info.radiant_count ?? 0) > 0) radiantMap[name] = info.radiant_count!;
    }
    return estimateFishingProfit(
      {
        fish: fishMap,
        fishRarity: rarityMap,
        radiantFish: radiantMap,
        unidentifiedCatches: totals?.total_unidentified_catches ?? 0,
        durationSecs: totalDuration,
      },
      profitSettings,
    );
  }, [profitSettings, totalDuration, totals?.fish, totals?.total_unidentified_catches]);

  const modeRarityTotals = useMemo(() => {
    const acc: Record<string, { gold: number; purple: number }> = {};
    for (const dayDoc of Object.values(data?.stats?.days ?? {})) {
      for (const session of dayDoc.sessions ?? []) {
        const mode = String(session.mode || 'spot');
        const bucket = acc[mode] ?? { gold: 0, purple: 0 };
        const rc = countFishMapByRarity(session.fish, session.fish_rarity ?? dayDoc.fish_rarity);
        bucket.gold += Math.max(rc.gold, session.gold_rarity_catches ?? 0);
        bucket.purple += Math.max(rc.purple, session.purple_catches ?? 0);
        acc[mode] = bucket;
      }
    }
    return acc;
  }, [data?.stats?.days]);

  const modeRows = useMemo(() => {
    const map = totals?.by_mode ?? {};
    return MODE_ORDER.map((mode) => {
      const rec = map[mode] ?? {
        sessions: 0,
        completed: 0,
        casts: 0,
        catches: 0,
        gold_catches: 0,
        purple_catches: 0,
        gold_rarity_catches: 0,
        new_catches: 0,
        unidentified_catches: 0,
        eats: 0,
        escaped: 0,
        timeouts: 0,
        duration_secs: 0,
        last_run_at: null,
      };
      const rareCounts = modeRarityTotals[mode] ?? { gold: 0, purple: 0 };
      return {
        mode,
        meta: MODE_META[mode],
        record: rec,
        goldQuality: Math.max(rareCounts.gold, rec.gold_rarity_catches ?? 0),
        purpleQuality: Math.max(rareCounts.purple, rec.purple_catches ?? 0),
        cph: calcCatchesPerHour(rec.catches, rec.duration_secs),
        goldRate: rec.catches > 0 ? Math.round((rec.gold_catches / rec.catches) * 100) : 0,
      };
    });
  }, [modeRarityTotals, totals?.by_mode]);

  const sortedAccounts = useMemo(
    () => sortFishingAccounts(data?.accounts ?? []),
    [data?.accounts],
  );
  const activeAccountKey = selectedAccountKey ?? data?.selected_key ?? 'default';
  const activeAccount = useMemo(
    () => sortedAccounts.find((acc) => acc.key === activeAccountKey) ?? null,
    [activeAccountKey, sortedAccounts],
  );

  const availableDayKeys = useMemo(() => Object.keys(data?.stats?.days ?? {}).sort(), [data?.stats?.days]);
  const latestRecordedDay = availableDayKeys[availableDayKeys.length - 1];
  const hasAnyStats = availableDayKeys.length > 0 || totalCatches > 0 || totalSessions > 0;
  const clearTarget = useMemo(
    () => resolveClearAccountTarget(data, activeAccountKey),
    [activeAccountKey, data],
  );

  const shiftMonth = (base: string, delta: number) => {
    const [y, m] = base.split('-').map(Number);
    const d = new Date(Date.UTC(y, (m || 1) - 1 + delta, 1));
    return d.toISOString().slice(0, 7);
  };
  const formatMonth = (base: string) => {
    const [y, m] = base.split('-').map(Number);
    return `Tháng ${m}/${y}`;
  };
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
  const openClearDialog = () => {
    if (!clearTarget) return;
    setPendingClearTarget(clearTarget);
  };
  const goToFlows = () => {
    if (shell) shell.navigateRootPage('main');
    else onClose();
  };
  const goToAssist = () => {
    if (shell) shell.navigateRootPage('assist');
  };

  return (
    <div className="flex flex-1 min-h-0 flex-col overflow-hidden bg-bg-canvas text-text-primary">
      {/* Chapter 8 Unified 56px Page Header (Mobile: compact 52px header + subbar for account/date controls) */}
      <header className="mp-page-header">
        <div className="mp-page-header-left">
          <MobileNavTrigger />
          {!isDesktopShell && (
            <button
              type="button"
              onClick={onClose}
              aria-label="Quay về giao diện chính"
              className="rounded-lg p-1.5 hover:bg-bg-hover"
            >
              <ArrowLeft className="h-5 w-5 text-text-secondary" />
            </button>
          )}
          <div role="tablist" aria-label="Chế độ xem thống kê" className="mp-rail min-w-0">
            <div className="mp-rail-scroll">
              <button
                type="button"
                role="tab"
                aria-selected={activeTab === 'daily'}
                onClick={() => setActiveTab('daily')}
                className={clsx('mp-rail-tab', activeTab === 'daily' && 'active')}
              >
                Báo cáo cá câu được
              </button>
              <button
                type="button"
                role="tab"
                aria-selected={activeTab === 'overview'}
                onClick={() => setActiveTab('overview')}
                className={clsx('mp-rail-tab', activeTab === 'overview' && 'active')}
              >
                Tổng quan tích lũy
              </button>
            </div>
          </div>

          {!isMobile && (sortedAccounts.length > 1 ? (
            <label className="inline-flex h-8 items-center gap-1.5 rounded-[8px] border border-border-strong bg-bg-elevated px-2.5 text-xs text-text-secondary">
              <User className="h-3.5 w-3.5 shrink-0 text-accent" />
              <select
                aria-label="Chuyển tài khoản thống kê"
                value={activeAccountKey}
                onChange={(e) => handleAccountChange(e.target.value)}
                className="bg-transparent text-xs font-semibold text-text-primary outline-none"
              >
                {sortedAccounts.map((acc) => (
                  <option key={acc.key} value={acc.key} className="bg-bg-elevated text-text-primary">
                    {formatFishingAccountOption(acc)}
                  </option>
                ))}
              </select>
            </label>
          ) : (
            activeAccount?.uid && (
              <span className="inline-flex h-8 items-center gap-1.5 rounded-[8px] border border-border bg-bg-elevated px-2.5 text-xs font-medium text-text-secondary tabular-nums">
                <User className="h-3.5 w-3.5 text-accent" />
                <span>{activeAccount.label}</span>
              </span>
            )
          ))}

          {!isMobile && liveActive && (
            <span className="mp-pill mp-pill-accent shrink-0">
              <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-accent" />
              Đang đồng bộ thời gian thực
            </span>
          )}
        </div>

        <div className="mp-page-header-right">
          {isMobile ? (
            <div className="inline-flex items-center gap-1.5 shrink-0">
              <button
                type="button"
                onClick={() => void loadStats()}
                disabled={loading}
                aria-label={t('redesign.mobile.refreshStats', 'Làm mới thống kê')}
                title={t('redesign.mobile.refreshStats', 'Làm mới thống kê')}
                className="w-9 h-9 rounded-[8px] border border-border-strong bg-bg-elevated text-text-secondary hover:bg-bg-hover hover:text-text-primary inline-flex items-center justify-center shrink-0 shadow-[var(--mp-shadow-ctrl)] transition-colors disabled:opacity-50"
              >
                <RefreshCw className={clsx('w-4 h-4', loading && 'animate-spin')} />
              </button>
              <button
                type="button"
                onClick={() => setMobileMoreOpen(true)}
                aria-label={t('redesign.mobile.moreActions', 'Thao tác khác')}
                title={t('redesign.mobile.moreActions', 'Thao tác khác')}
                className="w-9 h-9 rounded-[8px] border border-border-strong bg-bg-elevated text-text-secondary hover:bg-bg-hover hover:text-text-primary inline-flex items-center justify-center shrink-0 shadow-[var(--mp-shadow-ctrl)] transition-colors"
              >
                <MoreHorizontal className="w-4 h-4" />
              </button>
            </div>
          ) : (
            <>
              {activeTab === 'daily' && (
                <>
                  <div className="inline-flex h-8 items-center gap-1 rounded-[8px] border border-border bg-bg-elevated px-1 shadow-[var(--mp-shadow-ctrl)]">
                    <button
                      type="button"
                      onClick={() => setMonthKey((prev) => shiftMonth(prev, -1))}
                      aria-label="Tháng trước"
                      className="w-6 h-6 rounded-[4px] inline-flex items-center justify-center text-text-secondary hover:bg-bg-hover"
                    >
                      <ChevronLeft className="h-3.5 w-3.5" />
                    </button>
                    <span className="inline-flex items-center gap-1.5 px-1.5 text-[13px] font-semibold tabular-nums text-text-primary whitespace-nowrap">
                      <Calendar className="h-3.5 w-3.5 text-text-muted" />
                      <span>{formatMonth(monthKey)}</span>
                    </span>
                    <button
                      type="button"
                      onClick={() => setMonthKey((prev) => shiftMonth(prev, 1))}
                      aria-label="Tháng sau"
                      className="w-6 h-6 rounded-[4px] inline-flex items-center justify-center text-text-secondary hover:bg-bg-hover"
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
                      className="mp-btn mp-btn-sm hidden xl:inline-flex"
                    >
                      Bản ghi gần nhất
                    </button>
                  )}
                  <span className="w-px h-4 bg-border-strong mx-0.5" aria-hidden="true" />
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
                </>
              )}
              <button
                type="button"
                onClick={() => void loadStats()}
                disabled={loading}
                className="mp-btn mp-btn-sm"
              >
                <RefreshCw className={clsx('h-3.5 w-3.5', loading && 'animate-spin')} />
                <span>Làm mới</span>
              </button>
              <button
                type="button"
                onClick={openClearDialog}
                disabled={clearing || loading || !availableDayKeys.length || !clearTarget}
                className="mp-btn mp-btn-sm mp-btn-ghost text-error"
              >
                Xóa thống kê
              </button>
            </>
          )}
        </div>
      </header>

      {/* Mobile Subbar: Account selector + Live badge + Month stepper */}
      {isMobile && (sortedAccounts.length > 1 || activeAccount?.uid || liveActive || activeTab === 'daily') && (
        <div className="shrink-0 px-3 py-2 border-b border-border bg-bg-canvas flex flex-wrap items-center justify-between gap-2">
          {(sortedAccounts.length > 1 || activeAccount?.uid || liveActive) && (
            <div className="flex items-center gap-2 min-w-0">
              {sortedAccounts.length > 1 ? (
                <label className="inline-flex h-8 items-center gap-1.5 rounded-[8px] border border-border-strong bg-bg-elevated px-2 text-xs text-text-secondary max-w-[160px]">
                  <User className="h-3.5 w-3.5 shrink-0 text-accent" />
                  <select
                    aria-label="Chuyển tài khoản thống kê"
                    value={activeAccountKey}
                    onChange={(e) => handleAccountChange(e.target.value)}
                    className="bg-transparent text-xs font-semibold text-text-primary outline-none min-w-0 truncate"
                  >
                    {sortedAccounts.map((acc) => (
                      <option key={acc.key} value={acc.key} className="bg-bg-elevated text-text-primary">
                        {formatFishingAccountOption(acc)}
                      </option>
                    ))}
                  </select>
                </label>
              ) : (
                activeAccount?.uid && (
                  <span className="inline-flex h-8 items-center gap-1.5 rounded-[8px] border border-border bg-bg-elevated px-2 text-xs font-medium text-text-secondary tabular-nums truncate max-w-[150px]">
                    <User className="h-3.5 w-3.5 text-accent shrink-0" />
                    <span className="truncate">{activeAccount.label}</span>
                  </span>
                )
              )}
              {liveActive && (
                <span className="mp-pill mp-pill-accent shrink-0">
                  <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-accent" />
                  Thời gian thực
                </span>
              )}
            </div>
          )}

          {activeTab === 'daily' && (
            <div
              className={clsx(
                'flex items-center gap-1.5 shrink-0',
                !(sortedAccounts.length > 1 || activeAccount?.uid || liveActive) && 'w-full justify-between',
              )}
            >
              <div className="inline-flex h-8 items-center gap-0.5 rounded-[8px] border border-border bg-bg-elevated px-1 shadow-[var(--mp-shadow-ctrl)]">
                <button
                  type="button"
                  onClick={() => setMonthKey((prev) => shiftMonth(prev, -1))}
                  aria-label="Tháng trước"
                  className="w-6 h-6 rounded-[4px] inline-flex items-center justify-center text-text-secondary hover:bg-bg-hover"
                >
                  <ChevronLeft className="h-3.5 w-3.5" />
                </button>
                <span className="inline-flex items-center gap-1 px-1 text-xs font-semibold tabular-nums text-text-primary whitespace-nowrap">
                  <span>{formatMonth(monthKey)}</span>
                </span>
                <button
                  type="button"
                  onClick={() => setMonthKey((prev) => shiftMonth(prev, 1))}
                  aria-label="Tháng sau"
                  className="w-6 h-6 rounded-[4px] inline-flex items-center justify-center text-text-secondary hover:bg-bg-hover"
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
                className="mp-btn mp-btn-sm !px-2"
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
                  className="mp-btn mp-btn-sm !px-2"
                >
                  Bản ghi gần nhất
                </button>
              )}
            </div>
          )}
        </div>
      )}

      {/* Mobile Overflow Sheet */}
      {isMobile && mobileMoreOpen && (
        <MobileSheet
          open
          onClose={() => setMobileMoreOpen(false)}
          title={t('redesign.mobile.statsActions', 'Thao tác thống kê')}
        >
          <div className="divide-y divide-border py-1">
            {activeTab === 'daily' && (
              <button
                type="button"
                disabled={loading || !availableDayKeys.length || !clearTarget}
                onClick={() => {
                  setMobileMoreOpen(false);
                  handleExportJson();
                }}
                className="w-full h-11 px-4 flex items-center gap-3 text-[13px] font-medium text-text-primary hover:bg-bg-hover disabled:opacity-45 text-left"
              >
                <Download className="w-4 h-4 text-text-secondary shrink-0" />
                <span>Xuất JSON thống kê câu cá cục bộ</span>
              </button>
            )}
            <button
              type="button"
              disabled={clearing || loading || !availableDayKeys.length || !clearTarget}
              onClick={() => {
                setMobileMoreOpen(false);
                openClearDialog();
              }}
              className="w-full h-11 px-4 flex items-center gap-3 text-[13px] font-medium text-error hover:bg-error/10 disabled:opacity-45 text-left"
            >
              <Trash2 className="w-4 h-4 shrink-0" />
              <span>Xóa thống kê</span>
            </button>
          </div>
        </MobileSheet>
      )}

      {/* 主滚动区域 */}
      <div className="flex-1 min-h-0 overflow-y-auto px-3 py-3 md:px-6 md:py-5 flex flex-col">
        {activeTab === 'daily' ? (
          <FishingReportPanel
            key={activeAccountKey}
            data={data}
            expectedAccountKey={activeAccountKey}
            loading={loading}
            error={error}
            onRefresh={() => void loadStats()}
            onClear={handleClear}
            clearing={clearing}
            monthKey={monthKey}
            onMonthKeyChange={setMonthKey}
            selectedDay={selectedDay}
            onSelectedDayChange={setSelectedDay}
            hideToolbar
            onNavigateFlows={goToFlows}
            onNavigateAssist={goToAssist}
            canOpenAssist={tauriRuntime}
            profitSettings={profitSettings}
            onChangeProfitSettings={handleChangeProfitSettings}
          />
        ) : (
          <div className="w-full flex flex-col gap-4 shrink-0 lg:flex-1 lg:min-h-0">
            {/* 4 张核心 KPI 白卡（去多余图标，#107 焕彩为 0 常驻） */}
            <div className="grid grid-cols-2 gap-3 lg:grid-cols-4 shrink-0">
              <div className="mp-card p-3 sm:p-4 flex flex-col gap-2">
                <span className="text-xs font-medium text-text-muted">Cá tích lũy</span>
                <div className="text-xl sm:text-2xl font-bold leading-7 tabular-nums text-text-primary flex items-baseline gap-1">
                  <span>{totalCatches.toLocaleString('vi-VN')}</span>
                  <span className="text-[13px] font-medium text-text-secondary">con</span>
                </div>
                <div className="flex flex-wrap items-center gap-x-1.5 text-xs text-text-muted tabular-nums">
                  <span className="font-semibold text-[#b45309] dark:text-amber-300">
                    Vàng {raritySummary.goldCount.toLocaleString('vi-VN')}
                  </span>
                  <span>·</span>
                  <span className="font-semibold text-[#7c3aed] dark:text-purple-300">
                    Tím {raritySummary.purpleCount.toLocaleString('vi-VN')}
                  </span>
                  <span>·</span>
                  <span className="font-semibold text-[#c026d3] dark:text-fuchsia-300">
                    Rực rỡ {totalRadiant.toLocaleString('vi-VN')}
                  </span>
                  {totalGold > 0 && (
                    <>
                      <span>·</span>
                      <span>
                        Viền vàng {totalGold.toLocaleString('vi-VN')}({goldRate}%)
                      </span>
                    </>
                  )}
                  {totalNew > 0 && (
                    <>
                      <span>·</span>
                      <span>Sổ tay mới {totalNew}</span>
                    </>
                  )}
                </div>
              </div>

              <div className="mp-card p-3 sm:p-4 flex flex-col gap-2">
                <span className="text-xs font-medium text-text-muted">Tổng thời lượng và hiệu suất câu</span>
                <div className="text-lg sm:text-2xl font-bold leading-6 sm:leading-7 tabular-nums text-text-primary">
                  {formatDuration(totalDuration)}
                </div>
                <div className="text-xs text-text-muted tabular-nums">
                  {avgCph > 0
                    ? `Trung bình ${avgCph} con/giờ · tốt nhất một lượt ${bestCph > 0 ? `${bestCph} con/giờ` : '—'}`
                    : 'Trung bình 0 con/giờ · tốt nhất một lượt 0 con/giờ'}
                </div>
              </div>

              <div className="mp-card p-3 sm:p-4 flex flex-col gap-2">
                <span className="text-xs font-medium text-text-muted">Đồng hành và số buổi câu</span>
                <div className="text-xl sm:text-2xl font-bold leading-7 tabular-nums text-text-primary flex items-baseline gap-1">
                  <span>{totalSessions.toLocaleString('vi-VN')}</span>
                  <span className="text-[13px] font-medium text-text-secondary">buổi câu</span>
                </div>
                <div className="text-xs text-text-muted tabular-nums">
                  {activeDays > 0
                    ? `Đã ghi ${daysWithUser} ngày (hoạt động ${activeDays} ngày) · tỉ lệ thu cần ${catchRate}%`
                    : 'Đã ghi 0 ngày (hoạt động 0 ngày) · tỉ lệ thu cần 0%'}
                </div>
              </div>

              <div className="mp-card p-3 sm:p-4 flex flex-col gap-2">
                <span className="text-xs font-medium text-text-muted">Bộ sưu tập loài cá đã nhận diện</span>
                <div className="text-xl sm:text-2xl font-bold leading-7 tabular-nums text-text-primary flex items-baseline gap-1">
                  <span>{Object.keys(totals?.fish ?? {}).length}</span>
                  <span className="text-[13px] font-medium text-text-secondary">loài</span>
                </div>
                <div className="flex flex-wrap items-center gap-x-1.5 text-xs text-text-muted tabular-nums">
                  <span className="font-semibold text-[#b45309] dark:text-amber-300">
                    Vàng {raritySummary.goldSpecies} loài
                  </span>
                  <span>·</span>
                  <span className="font-semibold text-[#7c3aed] dark:text-purple-300">
                    Tím {raritySummary.purpleSpecies} loài
                  </span>
                  <span>·</span>
                  <span>Đã nhận diện {namedTotal.toLocaleString('vi-VN')} con</span>
                </div>
              </div>
            </div>

            {!loading && !hasAnyStats ? (
              <section className="flex-1 min-h-56 rounded-[8px] border border-dashed border-border-strong bg-bg-elevated flex flex-col items-center justify-center text-center gap-3 p-8">
                <h2 className="text-base font-bold text-text-primary">Chưa có bản ghi thống kê câu cá</h2>
                <p className="text-[13px] leading-5 text-text-muted max-w-[440px]">
                  Sau khi chạy câu cố định điểm, tuần tra bờ biển, vòng cầu chợ hoặc nhấc cần tự động thường trú, nơi đây sẽ tự tích lũy báo cáo ngày, sản lượng tím/vàng và rực rỡ, cùng xếp hạng loài cá toàn chu kỳ.
                </p>
                <div className="flex flex-wrap items-center justify-center gap-2 pt-1">
                  <button type="button" onClick={goToFlows} className="mp-btn mp-btn-sm mp-btn-primary">
                    Đến cấu hình luồng tự động để cấu hình nhiệm vụ câu cá
                  </button>
                  {tauriRuntime && (
                    <button type="button" onClick={goToAssist} className="mp-btn mp-btn-sm">
                      Mở hỗ trợ thường trú
                    </button>
                  )}
                </div>
              </section>
            ) : (
              <>
                {/* 累计收益估算白卡 */}
                <FishingProfitCard
                  title="Ước tính thu nhập cá tích lũy"
                  estimate={overviewProfitEstimate}
                  settings={profitSettings}
                  onChangeSettings={handleChangeProfitSettings}
                  emptyHint="Chưa có loài cá đã nhận diện có thể định giá, bật nhận diện tên cá sẽ tự ước tính thu nhập bán thẳng và canh cá thời vụ tích lũy."
                />

                {/* Bảng xếp hạng loài cá toàn chu kỳ白卡（4 列 .mp-table，符合 stats-01-overview.html） */}
                <section className="mp-card flex flex-col shrink-0">
                  <div className="mp-card-head flex-wrap">
                    <h2 className="mp-card-title">Bảng xếp hạng loài cá toàn chu kỳ</h2>
                    <div className="flex flex-wrap items-center gap-2 min-w-0 w-full sm:w-auto">
                      <div className="relative w-full sm:w-44">
                        <Search className="pointer-events-none absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-text-muted" />
                        <input
                          type="text"
                          value={speciesQuery}
                          onChange={(e) => setSpeciesQuery(e.target.value)}
                          placeholder="Tìm tên loài cá"
                          className="w-full h-8 rounded-[8px] border border-border-strong bg-bg-elevated pl-8 pr-2.5 text-xs text-text-primary outline-none focus:border-accent"
                        />
                      </div>
                      <Segmented
                        label="Lọc phẩm chất"
                        value={speciesRarityFilter}
                        onChange={setSpeciesRarityFilter}
                        options={
                          [
                            ['all', 'Tất cả'],
                            ['rare', 'Tím·Vàng'],
                            ['gold', 'Vàng'],
                            ['purple', 'Tím'],
                            ['radiant', 'Rực rỡ'],
                          ] as const
                        }
                      />
                      <Segmented
                        label="Sắp xếp loài cá"
                        value={speciesSort}
                        onChange={setSpeciesSort}
                        options={
                          [
                            ['count', 'Theo số lượng'],
                            ['rarity', 'Theo phẩm chất'],
                            ['recent', 'Theo gần nhất'],
                          ] as const
                        }
                      />
                    </div>
                  </div>

                  {loading && !data ? (
                    <div className="py-10 text-center text-sm text-text-muted">Đang đọc dữ liệu thống kê…</div>
                  ) : speciesRows.length === 0 ? (
                    <div className="p-8 text-center text-xs text-text-muted">
                      {speciesQuery || speciesRarityFilter !== 'all'
                        ? 'Trong điều kiện tìm kiếm hoặc lọc phẩm chất hiện tại chưa có bản ghi loài cá khớp.'
                        : 'Chưa có bản ghi thống kê loài cá.'}
                    </div>
                  ) : (
                    <div className="overflow-x-auto">
                      <table className="mp-table table-fixed w-full min-w-[600px]">
                        <colgroup>
                          <col className="w-[34%]" />
                          <col className="w-[18%]" />
                          <col className="w-[24%]" />
                          <col className="w-[24%]" />
                        </colgroup>
                        <thead>
                          <tr>
                            <th className="!pl-4">Tên loài cá</th>
                            <th>Độ hiếm</th>
                            <th className="r">Số lượng tích lũy / tỉ trọng</th>
                            <th className="r !pr-4">Câu được gần nhất</th>
                          </tr>
                        </thead>
                        <tbody>
                          {speciesRows.map((row) => {
                            const sharePct =
                              namedTotal > 0 ? Math.round((row.count / namedTotal) * 1000) / 10 : 0;
                            const priceInfo = lookupFishPriceInfo(row.name, row.rarity);
                            const unitWeighted = priceInfo
                              ? calcWeightedUnitPrice(priceInfo.sellPrices, profitSettings.starWeights)
                              : null;
                            const rowPriceTitle = priceInfo && unitWeighted !== null
                              ? `${fishDisplayName(row.name, i18n.language)} · đơn giá trọng số khoảng ${formatUnitDough(unitWeighted)} Tiền vụn (1★${priceInfo.sellPrices[0]} / 2★${priceInfo.sellPrices[1]} / 3★${priceInfo.sellPrices[2]}) · tích lũy khoảng ${formatDough(unitWeighted * row.count)} Tiền vụn`
                              : undefined;
                            return (
                              <tr key={row.name} title={rowPriceTitle}>
                                <td className="!pl-4">
                                  <span className="inline-flex items-center gap-2 font-medium text-text-primary">
                                    <span>{fishDisplayName(row.name, i18n.language)}</span>
                                    <RadiantBadge count={row.radiantCount} />
                                  </span>
                                </td>
                                <td>
                                  <span
                                    className={clsx(
                                      'mp-pill',
                                      row.rarity === 'gold'
                                        ? 'mp-pill-gold'
                                        : row.rarity === 'purple'
                                          ? 'mp-pill-purple'
                                          : 'mp-pill-neutral',
                                    )}
                                  >
                                    {row.rarity === 'gold'
                                      ? 'Vàng'
                                      : row.rarity === 'purple'
                                        ? 'Tím'
                                        : 'Thường'}
                                  </span>
                                </td>
                                <td className="r tabular-nums">
                                  <span className="font-semibold text-text-primary">
                                    {row.count.toLocaleString('vi-VN')}
                                  </span>
                                  <span className="inline-block w-12 text-xs text-text-muted ml-2">
                                    {sharePct}%
                                  </span>
                                </td>
                                <td className="r !pr-4 font-mono text-xs text-text-muted tabular-nums">
                                  {formatDateTime(row.lastCaughtAt)}
                                </td>
                              </tr>
                            );
                          })}
                        </tbody>
                      </table>
                    </div>
                  )}
                </section>

                {/* 分模式效率对比 */}
                <section className="mp-card shrink-0">
                  <div className="mp-card-head flex-wrap">
                    <h2 className="mp-card-title">So sánh thống kê các chế độ câu cá</h2>
                    {totals?.first_recorded_at && (
                      <span className="text-xs text-text-muted tabular-nums">
                        Ghi đầu tiên: {formatDateTime(totals.first_recorded_at)}
                      </span>
                    )}
                  </div>

                  <div className="divide-y divide-border">
                    {modeRows.map(
                      ({ mode, meta, record, goldQuality, purpleQuality, cph, goldRate: modeGoldRate }) => (
                        <div
                          key={mode}
                          className="flex flex-wrap items-center justify-between gap-3 px-4 py-3 text-sm"
                        >
                          <div className="min-w-0">
                            <div className="flex flex-wrap items-center gap-2">
                              <span className="mp-pill mp-pill-accent">{meta.shortLabel}</span>
                              <span className="font-medium text-text-primary">{meta.label}</span>
                              <span className="mp-pill mp-pill-neutral">{record.sessions} lần</span>
                            </div>
                            <p className="mt-1 text-xs text-text-muted">{meta.desc}</p>
                          </div>
                          <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs tabular-nums text-text-secondary">
                            <span>
                              Câu được{' '}
                              <strong className="font-semibold text-text-primary">
                                {record.catches.toLocaleString('vi-VN')}
                              </strong>{' '}
                              con
                            </span>
                            {goldQuality > 0 && (
                              <span className="font-semibold text-[#b45309] dark:text-amber-300">
                                Vàng {goldQuality.toLocaleString('vi-VN')}
                              </span>
                            )}
                            {purpleQuality > 0 && (
                              <span className="font-semibold text-[#7c3aed] dark:text-purple-300">
                                Tím {purpleQuality.toLocaleString('vi-VN')}
                              </span>
                            )}
                            {(record.radiant_catches ?? 0) > 0 && (
                              <span className="font-semibold text-[#c026d3] dark:text-fuchsia-300">
                                Rực rỡ {record.radiant_catches!.toLocaleString('vi-VN')}
                              </span>
                            )}
                            {record.gold_catches > 0 && (
                              <span>
                                Viền vàng {record.gold_catches} ({modeGoldRate}%)
                              </span>
                            )}
                            {cph > 0 && <span>{cph} con/giờ</span>}
                            <span>Thời lượng {formatDuration(record.duration_secs)}</span>
                            <span className="text-text-muted">
                              Gần nhất: {formatDateTime(record.last_run_at)}
                            </span>
                          </div>
                        </div>
                      ),
                    )}
                  </div>
                </section>
              </>
            )}
          </div>
        )}
      </div>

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
            void handleClear(target);
          }
        }}
        onCancel={() => setPendingClearTarget(null)}
      />
    </div>
  );
}
