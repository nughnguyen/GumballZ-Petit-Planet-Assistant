import { useTranslation } from 'react-i18next';
import clsx from 'clsx';
import { GAME_ICONS } from '@/assets/gameIcons';
import type { PageView } from '@/stores/types';
import { useShell } from './ShellContext';

/**
 * Dashboard bento grid (neo-brutalism): thẻ kích thước khác nhau dẫn tới
 * các màn chính — daily, câu cá, nấu ăn, trợ lý thường trú, sổ tay, thống kê.
 * Chỉ điều hướng, không đổi logic nhiệm vụ.
 */
interface BentoTile {
  page: PageView;
  labelKey: string;
  fallback: string;
  descKey: string;
  descFallback: string;
  iconSrc: string;
  tone: 'pink' | 'violet' | 'blue' | 'yellow' | 'mint' | 'peach';
  wide?: boolean;
}

const TILES: BentoTile[] = [
  {
    page: 'main',
    labelKey: 'bento.daily',
    fallback: 'Nhiệm vụ hằng ngày',
    descKey: 'bento.dailyDesc',
    descFallback: 'Chạy loạt nhiệm vụ tự động theo lịch của bạn',
    iconSrc: GAME_ICONS.footprint,
    tone: 'pink',
    wide: true,
  },
  {
    page: 'assist',
    labelKey: 'bento.fishing',
    fallback: 'Câu cá',
    descKey: 'bento.fishingDesc',
    descFallback: 'Câu cá tự động trong trợ lý thường trú',
    iconSrc: GAME_ICONS.fish,
    tone: 'blue',
  },
  {
    page: 'cooking',
    labelKey: 'bento.cooking',
    fallback: 'Nấu ăn',
    descKey: 'bento.cookingDesc',
    descFallback: 'Công thức và nguyên liệu nấu ăn',
    iconSrc: GAME_ICONS.dish,
    tone: 'yellow',
  },
  {
    page: 'assist',
    labelKey: 'bento.assist',
    fallback: 'Trợ lý thường trú',
    descKey: 'bento.assistDesc',
    descFallback: 'Hỗ trợ nền khi bạn chơi game',
    iconSrc: GAME_ICONS.plan,
    tone: 'violet',
  },
  {
    page: 'neighbor',
    labelKey: 'bento.handbook',
    fallback: 'Sổ tay',
    descKey: 'bento.handbookDesc',
    descFallback: 'Hàng xóm, sinh vật và khám phá biển sao',
    iconSrc: GAME_ICONS.npc,
    tone: 'mint',
  },
  {
    page: 'statistics',
    labelKey: 'bento.statistics',
    fallback: 'Thống kê',
    descKey: 'bento.statisticsDesc',
    descFallback: 'Kết quả chạy nhiệm vụ theo thời gian',
    iconSrc: GAME_ICONS.cards,
    tone: 'peach',
  },
];

export function BentoDashboard() {
  const { t } = useTranslation();
  const { navigateRootPage } = useShell();

  return (
    <section aria-label={t('bento.title', 'Bảng điều khiển')} className="gz-bento-wrap">
      <div className="gz-bento-grid">
        {TILES.map((tile) => (
          <button
            key={`${tile.page}-${tile.labelKey}`}
            type="button"
            onClick={() => navigateRootPage(tile.page)}
            className={clsx('gz-bento-tile', `gz-bento-${tile.tone}`, tile.wide && 'gz-bento-wide')}
          >
            <span className="gz-bento-icon" aria-hidden="true">
              <img src={tile.iconSrc} alt="" className="select-none" />
            </span>
            <span className="min-w-0">
              <span className="gz-bento-label">{t(tile.labelKey, tile.fallback)}</span>
              <span className="gz-bento-desc">{t(tile.descKey, tile.descFallback)}</span>
            </span>
          </button>
        ))}
      </div>
    </section>
  );
}
