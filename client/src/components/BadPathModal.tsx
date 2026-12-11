import { useTranslation } from 'react-i18next';
import { GITHUB_URL } from '@/config/author';
import { Download } from 'lucide-react';
import { exit } from '@tauri-apps/plugin-process';
import { useAppStore } from '@/stores/appStore';
import { flushFileLogs } from '@/utils/logger';

export type BadPathType = 'root' | 'temp' | 'patch' | 'incomplete';

const RELEASES_URL = `${GITHUB_URL}/releases`;

interface BadPathModalProps {
  show: boolean;
  type: BadPathType;
}

export function BadPathModal({ show, type }: BadPathModalProps) {
  const { t } = useTranslation();
  const basePath = useAppStore((s) => s.basePath);

  const handleExit = async () => {
    await flushFileLogs(1500);
    await exit(0);
  };

  const handleOpenReleases = () => {
    void import('@tauri-apps/plugin-opener')
      .then(({ openUrl }) => openUrl(RELEASES_URL))
      .catch(() => {
        window.open(RELEASES_URL, '_blank', 'noopener,noreferrer');
      });
  };

  if (!show) return null;

  const isLinux =
    typeof navigator !== 'undefined' &&
    /linux/i.test(navigator.userAgent) &&
    !/windows|win32|win64/i.test(navigator.userAgent);
  const isPackageIssue = type === 'patch' || type === 'incomplete';
  const showWindowsPackageGuide = isPackageIssue && !(type === 'incomplete' && isLinux);

  const kickerTitle =
    type === 'patch'
      ? t('badPath.patchHeader', 'Tải về từ đắp vá tăng dần bởi lỗi')
      : type === 'incomplete'
        ? t('badPath.incompleteHeader', 'Cài đặt đầy đủ')
        : t('badPath.title', 'Vị trí không đúng');

  const mainTitle =
    type === 'root'
      ? t('badPath.rootTitle', 'Đừng đặt chương trình vào gốc đĩa!')
      : type === 'temp'
        ? t('badPath.tempTitle', 'Có vẻ như anh đã chạy trực tiếp từ kho lưu trữ.')
        : type === 'patch'
          ? t('badPath.patchTitle', 'Thư mục này là một bảng cập nhật tăng dần và không thể chạy đứng vững')
          : t('badPath.incompleteTitle', 'Thiếu cơ sở lõi hoặc tập tin thời gian chạy');

  const mainDescription =
    type === 'root'
      ? t(
          'badPath.rootDescription',
          'Chạy ra khỏi gốc ổ đĩa (như C:\\ hay D:\\) có thể gây ra vấn đề. Vui lòng di chuyển nó tới thư mục, như « D:\\ my apps\\. »',
        )
      : type === 'temp'
        ? t(
            'badPath.tempDescription',
            'Chương trình đang chạy từ một thư mục tạm thời. Nó có thể biến mất khi đóng cửa. Xin vui lòng chiết xuất các kho lưu vào một thư mục, sau đó chạy chương trình từ đó.',
          )
        : type === 'patch'
          ? t(
              'badPath.patchDescription',
              'Kho lưu vá (.patch.zip) chỉ chứa các tập tin đã thay đổi mà không cần khung hoặc thời gian chạy Python, vì vậy việc trích xuất một điều trực tiếp không thể kết nối đến cửa sổ trò chơi. Hãy tải về và lấy gói xách tay đầy đủ thay thế.',
            )
          : type === 'incomplete' && isLinux
            ? t(
                'badPath.linuxIncompleteDescription',
                'Thư viện MaaFramework (maafw / libMaaFramework. so) không tìm thấy trong thư mục ứng dụng. Mở lại toàn bộ kho lưu trữ Linux hoặc đặt các thư viện Linux MaaFramework trong thư mục maafw và thử lại.',
              )
            : t(
                'badPath.incompleteDescription',
                'Khuôn khổ cốt lõi (maafw) hoặc alard Python thời gian chạy bị thiếu từ thư mục này. Điều này thường xảy ra nếu các kho lưu trữ chỉ được chiết xuất một phần, các hồ sơ cũ được di chuyển một mình, hoặc các tập tin chống vi khuẩn bị cách ly. Hãy tải về và trích gói đầy đủ vào thư mục đã đóng.',
              );

  return (
    <div
      data-mp-blocking-modal="true"
      className="fixed inset-x-0 bottom-0 top-[var(--mp-titlebar-height,0px)] z-50 flex items-center justify-center bg-bg-primary p-6 sm:p-10"
    >
      <div className="w-full max-w-[480px] flex flex-col gap-4">
        <span className="text-xs font-semibold text-error">{kickerTitle}</span>
        <h1 className="text-2xl font-semibold leading-8 text-text-primary">{mainTitle}</h1>
        <p className="text-sm leading-[22px] text-text-secondary">{mainDescription}</p>

        {basePath && (
          <div className="rounded-[8px] border border-border bg-bg-panel px-3 py-2.5 font-mono text-[13px] text-text-primary break-all">
            {basePath}
          </div>
        )}

        {showWindowsPackageGuide ? (
          <div className="rounded-[8px] border border-border bg-bg-panel px-3.5 py-3 space-y-1.5 text-xs">
            <p className="font-medium text-text-primary">
              {t('badPath.packageGuideTitle', 'Chọn tập tin tải về đúng:')}
            </p>
            <p className="text-text-secondary">
              {t('badPath.packageFullLine', '✅ Gói đầy đủ: GumballZ-Petit-Planet-Assistant-vX.X.X-win-x86_64.zip (dùng bản này khi cài mới)')}
            </p>
            <p className="text-text-muted">
              {t('badPath.packagePatchLine', 'Tập tin mạng màu: *- from-v*.patch.zip (chỉ để tự động đóng gói)')}
            </p>
          </div>
        ) : !isPackageIssue ? (
          <p className="text-xs leading-5 text-text-muted">
            {t(
              'badPath.hint',
              'Gợi ý: Chúng tôi đề nghị lấy một thư mục tận tụy như "D:\\ MaaXXX". Tránh mặt bàn làm việc hoặc tải xuống để quản lý dễ dàng hơn.',
            )}
          </p>
        ) : null}

        <div className="flex flex-wrap items-center gap-3 pt-2">
          {showWindowsPackageGuide && (
            <button
              type="button"
              onClick={handleOpenReleases}
              className="mp-btn mp-btn-primary"
            >
              <Download className="w-4 h-4" />
              <span>{t('badPath.downloadFull', 'Tải về hết gói')}</span>
            </button>
          )}
          <button
            type="button"
            onClick={handleExit}
            className={showWindowsPackageGuide ? 'mp-btn' : 'mp-btn mp-btn-primary'}
          >
            {t('badPath.exit', 'Thoát')}
          </button>
        </div>
      </div>
    </div>
  );
}
