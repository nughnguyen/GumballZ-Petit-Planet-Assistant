import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { useTranslation } from 'react-i18next';
import clsx from 'clsx';
import { MessageCircle, Settings, X } from 'lucide-react';
import { useShallow } from 'zustand/react/shallow';
import { GAME_ICONS } from '@/assets/gameIcons';
import { useAppStore } from '@/stores/appStore';
import { nextDailyResetCountdown } from '@/stores/accountStateStore';
import type { PageView } from '@/stores/types';
import { useIsMobile } from '@/hooks/useIsMobile';
import { isTauri } from '@/utils/paths';
import { useModalFocusTrap } from '@/components/ui/Modal';
import { useShell } from './ShellContext';
import { AuthorSupportButton, openAuthorLink } from '@/components/AuthorSupport';
import { AUTHOR_NAME, BRAND, DISCORD_URL, ZALO_URL } from '@/config/author';

interface SidebarNavItem {
  page: PageView;
  labelKey: string;
  fallback: string;
  iconSrc: string;
  desktopOnly?: boolean;
}

const PLANNING_ITEMS: SidebarNavItem[] = [
  { page: 'crop', labelKey: 'quickAssist.cropTileTitle', fallback: 'Cây trồng', iconSrc: GAME_ICONS.wheat },
  { page: 'flower', labelKey: 'quickAssist.flowerTileTitle', fallback: 'Hoa', iconSrc: GAME_ICONS.flower },
  { page: 'cooking', labelKey: 'quickAssist.cookingTileTitle', fallback: 'Nấu ăn', iconSrc: GAME_ICONS.dish },
];

const HANDBOOK_ITEMS: SidebarNavItem[] = [
  { page: 'neighbor', labelKey: 'handbook.neighbors', fallback: 'Sổ tay hàng xóm', iconSrc: GAME_ICONS.npc },
  { page: 'creature', labelKey: 'handbook.creatures', fallback: 'Sổ tay sinh vật', iconSrc: GAME_ICONS.shell },
  { page: 'starsea', labelKey: 'handbook.starsea', fallback: 'Khám phá Biển Sao', iconSrc: GAME_ICONS.starsea },
];

const COMMUNITY_TOOL_ITEMS: SidebarNavItem[] = [
  { page: 'aggregator', labelKey: 'aggregator.tabTitle', fallback: 'Thị trường cộng đồng', iconSrc: GAME_ICONS.ticket },
  {
    page: 'assist',
    labelKey: 'residentAssist.title',
    fallback: 'Trợ lý thường trú',
    iconSrc: GAME_ICONS.plan,
    desktopOnly: true,
  },
  { page: 'statistics', labelKey: 'statistics.title', fallback: 'Thống kê', iconSrc: GAME_ICONS.cards },
];

export function DesktopSidebar() {
  const { t } = useTranslation();
  const isMobile = useIsMobile();
  const { navigateRootPage, mobileDrawerOpen, setMobileDrawerOpen } = useShell();
  const drawerRef = useRef<HTMLElement>(null);
  const tauriRuntime = isTauri();
  const [now, setNow] = useState(() => Date.now());
  const closeDrawer = useCallback(() => setMobileDrawerOpen(false), [setMobileDrawerOpen]);

  const { currentPage, instances, activeInstanceId, instanceConnectionStatus } = useAppStore(
    useShallow((state) => ({
      currentPage: state.currentPage,
      instances: state.instances,
      activeInstanceId: state.activeInstanceId,
      instanceConnectionStatus: state.instanceConnectionStatus,
    })),
  );
  const connectionStatus = activeInstanceId
    ? instanceConnectionStatus[activeInstanceId]
    : undefined;
  const isConnected = connectionStatus === 'Connected';
  const isConnecting = connectionStatus === 'Connecting';

  useEffect(() => {
    if (!isMobile && mobileDrawerOpen) {
      setMobileDrawerOpen(false);
    }
  }, [isMobile, mobileDrawerOpen, setMobileDrawerOpen]);

  useEffect(() => {
    if (!isMobile || !mobileDrawerOpen) return;
    setNow(Date.now());
    const timer = window.setInterval(() => setNow(Date.now()), 30_000);
    return () => {
      window.clearInterval(timer);
    };
  }, [isMobile, mobileDrawerOpen]);

  useModalFocusTrap({
    active: isMobile && mobileDrawerOpen,
    containerRef: drawerRef,
    onEscape: closeDrawer,
  });

  const runningCount = useMemo(
    () => instances.filter((inst) => inst.isRunning).length,
    [instances],
  );

  const visibleTools = useMemo(
    () => COMMUNITY_TOOL_ITEMS.filter((item) => !item.desktopOnly || tauriRuntime),
    [tauriRuntime],
  );

  const resetCountdown = nextDailyResetCountdown(now);

  const connectionBlock = (
    <div className="gz-connection" role="status">
      <span
        className={clsx(
          'gz-connection-dot',
          isConnected ? 'is-connected' : isConnecting ? 'is-connecting' : 'is-disconnected',
        )}
        aria-hidden="true"
      />
      <span className="min-w-0 truncate">
        {isConnected
          ? t('sidebar.connected', 'Đã kết nối game')
          : isConnecting
            ? t('sidebar.connecting', 'Đang kết nối…')
            : t('sidebar.disconnected', 'Chưa kết nối game')}
      </span>
    </div>
  );

  const socialRow = (
    <div className="flex gap-1.5">
      <button type="button" onClick={() => openAuthorLink(ZALO_URL)} className="gz-social-btn">
        <MessageCircle className="h-3.5 w-3.5" aria-hidden="true" />
        <span>Zalo</span>
      </button>
      {DISCORD_URL !== '' && (
        <button type="button" onClick={() => openAuthorLink(DISCORD_URL)} className="gz-social-btn">
          <MessageCircle className="h-3.5 w-3.5" aria-hidden="true" />
          <span>Discord</span>
        </button>
      )}
    </div>
  );

  const renderNavItem = (item: SidebarNavItem, mobileRow = false) => {
    const active = currentPage === item.page;
    return (
      <button
        key={item.page}
        type="button"
        onClick={() => navigateRootPage(item.page)}
        aria-current={active ? 'page' : undefined}
        className={clsx(
          'gz-nav-item select-none focus-visible:outline-2 focus-visible:outline-accent',
          mobileRow && 'min-h-[42px]',
          active && 'is-active',
        )}
      >
        <span className="gz-nav-icon" aria-hidden="true">
          <img src={item.iconSrc} alt="" className="select-none" />
        </span>
        <span className="flex-1 min-w-0 truncate">{t(item.labelKey, item.fallback)}</span>
      </button>
    );
  };

  const navContent = (mobileRow: boolean) => (
    <nav className="flex-1 min-h-0 overflow-y-auto p-3 flex flex-col gap-4">
      {/* Pinned primary entry: 自动流 */}
      <div>
        <button
          id={mobileRow ? 'mobile-sidebar-autoflow-entry' : 'sidebar-autoflow-entry'}
          type="button"
          onClick={() => navigateRootPage('main')}
          aria-current={currentPage === 'main' ? 'page' : undefined}
          className={clsx(
            'gz-nav-item gz-nav-item-primary focus-visible:outline-2 focus-visible:outline-accent',
            mobileRow && 'min-h-[44px]',
            currentPage === 'main' && 'is-active',
          )}
        >
          <span className="gz-nav-icon" aria-hidden="true">
            <img src={GAME_ICONS.footprint} alt="" className="select-none" />
          </span>
          <span className="flex-1 min-w-0 truncate">
            {t('redesign.nav.instances', 'Phiên chạy')}
          </span>
          {runningCount > 0 && (
            <span
              className="inline-flex items-center gap-1 px-1.5 h-5 rounded-full bg-[var(--mp-accent-soft)] border border-[var(--mp-selected-border)] text-accent text-[12px] font-semibold tabular-nums shrink-0"
              title={t('redesign.nav.running')}
            >
              <span className="w-1.5 h-1.5 rounded-full bg-accent task-running-indicator" />
              <span>{runningCount > 1 ? runningCount : t('redesign.nav.running', 'Đang chạy')}</span>
            </span>
          )}
        </button>
      </div>

      {/* Group 1: 规划 */}
      <div className="space-y-1">
        <div className="gz-nav-group-label">
          {t('redesign.nav.planning', 'Đang lên kế hoạch')}
        </div>
        <div className="space-y-1">{PLANNING_ITEMS.map((item) => renderNavItem(item, mobileRow))}</div>
      </div>

      {/* Group 2: 图鉴 */}
      <div className="space-y-1">
        <div className="gz-nav-group-label">
          {t('handbook.menu', 'Sổ tay Petit Planet')}
        </div>
        <div className="space-y-1">{HANDBOOK_ITEMS.map((item) => renderNavItem(item, mobileRow))}</div>
      </div>

      {/* Group 3: 社区与工具 */}
      <div className="space-y-1">
        <div className="gz-nav-group-label">
          {t('redesign.nav.communityAndTools', 'Cộng đồng & Công cụ')}
        </div>
        <div className="space-y-1">{visibleTools.map((item) => renderNavItem(item, mobileRow))}</div>
      </div>
    </nav>
  );

  if (isMobile) {
    if (!mobileDrawerOpen) return null;

    return createPortal(
      <div className="fixed inset-0 z-[140] flex select-none" data-testid="mobile-nav-drawer">
        {/* Dimmed backdrop */}
        <div
          aria-hidden="true"
          onClick={() => setMobileDrawerOpen(false)}
          className="absolute inset-0 bg-black/45 transition-opacity"
        />

        {/* Slide-out drawer constrained to min(212px, 70vw) so <375px still leaves ample tappable backdrop */}
        <aside
          ref={drawerRef}
          role="dialog"
          aria-modal="true"
          aria-label={t('redesign.nav.sidebarLabel', 'Navigation')}
          className="gz-sidebar relative z-10 w-[min(232px,78vw)] max-w-[100vw] h-full border-r border-border-chrome shadow-[var(--mp-shadow-dialog)] flex flex-col min-h-0"
        >
          {/* Drawer header */}
          <div className="h-[52px] shrink-0 px-3 border-b border-border-chrome flex items-center justify-between gap-2">
            <div className="pl-1 flex items-center gap-2 min-w-0">
              <span className="gz-brand-mark" style={{ width: 32, height: 32, borderRadius: 11, fontSize: 16 }} aria-hidden="true">
                G
              </span>
              <span className="min-w-0">
                <span className="gz-brand-name block truncate" title={BRAND}>
                  {BRAND}
                </span>
                <span className="gz-brand-sub block truncate">{AUTHOR_NAME}</span>
              </span>
            </div>
            <button
              type="button"
              onClick={() => setMobileDrawerOpen(false)}
              aria-label={t('common.close')}
              title={t('common.close')}
              className="w-8 h-8 rounded-[8px] inline-flex items-center justify-center text-text-secondary hover:bg-bg-hover hover:text-text-primary transition-colors shrink-0"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          {navContent(true)}

          {/* Drawer footer: Settings + Daily Reset moved out of mobile StatusBar */}
          <div className="shrink-0 border-t border-border-chrome px-3 pt-2.5 pb-[max(0.75rem,env(safe-area-inset-bottom))] flex flex-col gap-2">
            {connectionBlock}
            <AuthorSupportButton />
            {socialRow}
            <button
              type="button"
              onClick={() => navigateRootPage('settings')}
              aria-current={currentPage === 'settings' ? 'page' : undefined}
              className={clsx(
                'gz-nav-item min-h-[42px] focus-visible:outline-2 focus-visible:outline-accent',
                currentPage === 'settings' && 'is-active',
              )}
            >
              <Settings
                className={clsx(
                  'w-4 h-4 shrink-0',
                  currentPage === 'settings' ? 'text-accent' : 'text-text-muted',
                )}
                strokeWidth={1.75}
              />
              <span className="flex-1 min-w-0 truncate">{t('settings.title', 'Cài đặt')}</span>
            </button>
            <div className="px-2 flex items-center justify-between gap-2 text-[12px] text-text-muted tabular-nums">
              <span className="truncate">{t('redesign.status.dailyReset', { time: resetCountdown })}</span>
            </div>
          </div>
        </aside>
      </div>,
      document.body,
    );
  }

  return (
    <aside
      aria-label={t('redesign.nav.sidebarLabel', 'Navigation')}
      className="gz-sidebar w-[var(--mp-sidebar-width)] shrink-0 border-r border-border-chrome flex flex-col min-h-0 select-none"
    >
      {/* Brand GumballZ */}
      <div className="flex items-center gap-2.5 px-4 pb-1 pt-4">
        <span className="gz-brand-mark" aria-hidden="true">
          G
        </span>
        <span className="min-w-0">
          <span className="gz-brand-name block" title={BRAND}>
            {BRAND}
          </span>
          <span className="gz-brand-sub block truncate">{AUTHOR_NAME}</span>
        </span>
      </div>

      {navContent(false)}

      {/* Chân sidebar: Ủng hộ tác giả (cố định) + Cài đặt */}
      <div className="shrink-0 border-t-[3px] border-[var(--gz-ink)] px-3 py-2.5 flex flex-col gap-1.5">
        {connectionBlock}
        <AuthorSupportButton />
        {socialRow}
        <button
          type="button"
          onClick={() => navigateRootPage('settings')}
          aria-current={currentPage === 'settings' ? 'page' : undefined}
          className={clsx(
            'gz-nav-item focus-visible:outline-2 focus-visible:outline-accent',
            currentPage === 'settings' && 'is-active',
          )}
        >
          <Settings
            className={clsx(
              'w-4 h-4 shrink-0',
              currentPage === 'settings' ? 'text-accent' : 'text-text-muted',
            )}
            strokeWidth={1.75}
          />
          <span className="flex-1 min-w-0 truncate">{t('settings.title', 'Cài đặt')}</span>
        </button>
      </div>
    </aside>
  );
}
