import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Check, Copy, ExternalLink, Github, Heart, MessageCircle, X } from 'lucide-react';
import clsx from 'clsx';
import { openUrl } from '@tauri-apps/plugin-opener';

import {
  AUTHOR_NAME,
  BRAND,
  DISCORD_URL,
  GITHUB_URL,
  SUPPORT_AMOUNT_PRESETS,
  SUPPORT_PAGE_URL,
  VIETQR_ACCOUNT_NAME,
  VIETQR_ACCOUNT_NO,
  VIETQR_BANK_NAME,
  VIETQR_TRANSFER_NOTE,
  ZALO_URL,
  buildVietQrUrl,
} from '@/config/author';
import { ModalPortal, useModalFocusTrap } from '@/components/ui/Modal';
import { isTauri, loggers } from '@/utils';

/**
 * Ủng hộ tác giả (quy tắc chung của mọi tool GumballZ): nút cố định ở
 * sidebar + mục trong Settings/About dùng chung panel này.
 * Chuỗi qua i18n key authorSupport.* (en-US đã có; vi-VN chờ bổ sung —
 * fallback tiếng Việt trong t() để giao diện Việt không bao giờ hiện key thô).
 */

function useSupportStrings() {
  const { t, i18n } = useTranslation();
  const isVi = (i18n.language || '').toLowerCase().startsWith('vi');
  const s = {
    supportAuthor: t('authorSupport.supportAuthor', 'Ủng hộ tác giả'),
    title: t('authorSupport.title', 'Ủng hộ tác giả'),
    subtitle: t('authorSupport.subtitle', {
      brand: BRAND,
      author: AUTHOR_NAME,
      defaultValue:
        '{{brand}} miễn phí. Nếu tool giúp ích cho bạn, mời tác giả {{author}} một ly cà phê nhé!',
    }),
    scanHint: t(
      'authorSupport.scanHint',
      'Quét mã bằng app ngân hàng — số tiền và nội dung đã điền sẵn.',
    ),
    customAmount: t('authorSupport.customAmount', 'Số tiền khác (VNĐ)'),
    customPlaceholder: t('authorSupport.customPlaceholder', 'Nhập số tiền…'),
    bank: t('authorSupport.bank', 'Ngân hàng'),
    accountNo: t('authorSupport.accountNo', 'Số tài khoản'),
    accountName: t('authorSupport.accountName', 'Chủ tài khoản'),
    transferNote: t('authorSupport.transferNote', 'Nội dung chuyển khoản'),
    copy: t('authorSupport.copy', 'Sao chép'),
    copied: t('authorSupport.copied', 'Đã chép'),
    zalo: t('authorSupport.zalo', 'Nhắn Zalo'),
    discord: t('authorSupport.discord', 'Discord'),
    github: t('authorSupport.github', 'GitHub'),
    supportPage: t('authorSupport.supportPage', 'Trang ủng hộ'),
    qrError: t(
      'authorSupport.qrError',
      'Không tải được mã QR (kiểm tra mạng), bạn vẫn chuyển khoản theo thông tin bên cạnh.',
    ),
    close: t('authorSupport.close', 'Đóng'),
  };
  return { s, isVi };
}

type SupportStrings = ReturnType<typeof useSupportStrings>['s'];

/** Mở link ngoài đúng cơ chế sẵn có của app (Tauri opener / tab mới trên web). */
export function openAuthorLink(url: string): void {
  if (isTauri()) {
    openUrl(url).catch((err) => {
      loggers.ui.error('Failed to open external URL:', err);
    });
  } else {
    window.open(url, '_blank', 'noopener,noreferrer');
  }
}

async function copyText(text: string): Promise<boolean> {
  try {
    await navigator.clipboard.writeText(text);
    return true;
  } catch {
    // Fallback cho webview cũ không có Clipboard API.
    try {
      const textarea = document.createElement('textarea');
      textarea.value = text;
      textarea.style.position = 'fixed';
      textarea.style.opacity = '0';
      document.body.appendChild(textarea);
      textarea.select();
      const ok = document.execCommand('copy');
      document.body.removeChild(textarea);
      return ok;
    } catch {
      return false;
    }
  }
}

function CopyRow({
  label,
  value,
  mono,
  s,
}: {
  label: string;
  value: string;
  mono?: boolean;
  s: SupportStrings;
}) {
  const [copied, setCopied] = useState(false);
  const timerRef = useRef<number | undefined>(undefined);

  useEffect(() => () => window.clearTimeout(timerRef.current), []);

  const handleCopy = useCallback(async () => {
    if (await copyText(value)) {
      setCopied(true);
      window.clearTimeout(timerRef.current);
      timerRef.current = window.setTimeout(() => setCopied(false), 1600);
    }
  }, [value]);

  return (
    <div className="gz-support-row">
      <div className="min-w-0">
        <div className="text-[11px] font-semibold uppercase tracking-wide text-text-muted">
          {label}
        </div>
        <div
          className={clsx(
            'truncate text-[13px] font-semibold text-text-primary',
            mono && 'font-mono tracking-wide',
          )}
          title={value}
        >
          {value}
        </div>
      </div>
      <button
        type="button"
        onClick={handleCopy}
        className={clsx('mp-btn mp-btn-sm shrink-0', copied && 'gz-copied-btn')}
        aria-label={`${s.copy}: ${label}`}
      >
        {copied ? <Check className="h-3.5 w-3.5" /> : <Copy className="h-3.5 w-3.5" />}
        <span>{copied ? s.copied : s.copy}</span>
      </button>
    </div>
  );
}

/** Panel QR + chọn số tiền + thông tin chuyển khoản (dùng chung modal & About). */
export function AuthorSupportPanel() {
  const { s, isVi } = useSupportStrings();
  const [preset, setPreset] = useState<number>(SUPPORT_AMOUNT_PRESETS[1]);
  const [customAmount, setCustomAmount] = useState('');
  const [qrFailed, setQrFailed] = useState(false);

  const customValue = useMemo(() => {
    const digits = customAmount.replace(/\D/g, '');
    return digits ? Number(digits) : 0;
  }, [customAmount]);

  const amount = customValue > 0 ? customValue : preset;
  const qrUrl = useMemo(() => buildVietQrUrl(amount), [amount]);

  useEffect(() => {
    setQrFailed(false);
  }, [qrUrl]);

  const formatAmount = useCallback(
    (value: number) =>
      `${new Intl.NumberFormat(isVi ? 'vi-VN' : 'en-US').format(value)}${isVi ? 'đ' : ' VND'}`,
    [isVi],
  );

  return (
    <div className="flex flex-wrap gap-5">
      {/* QR */}
      <div className="flex shrink-0 flex-col items-center gap-2">
        <div className="gz-qr-frame">
          {qrFailed ? (
            <div className="flex h-[220px] w-[220px] items-center justify-center p-4 text-center text-xs leading-5 text-text-secondary">
              {s.qrError}
            </div>
          ) : (
            <img
              key={qrUrl}
              src={qrUrl}
              alt={`VietQR ${VIETQR_BANK_NAME} ${VIETQR_ACCOUNT_NO}`}
              width={220}
              height={220}
              className="block h-[220px] w-[220px] rounded-[10px]"
              onError={() => setQrFailed(true)}
            />
          )}
        </div>
        <div className="max-w-[232px] text-center text-xs leading-5 text-text-muted">
          {s.scanHint}
        </div>
        <div className="gz-gradient-text text-lg font-extrabold tabular-nums">
          {formatAmount(amount)}
        </div>
      </div>

      {/* Số tiền + thông tin chuyển khoản */}
      <div className="min-w-[240px] flex-1">
        <div className="flex flex-wrap gap-2">
          {SUPPORT_AMOUNT_PRESETS.map((value) => (
            <button
              key={value}
              type="button"
              onClick={() => {
                setPreset(value);
                setCustomAmount('');
              }}
              aria-pressed={customValue === 0 && preset === value}
              className={clsx(
                'gz-amount-chip',
                customValue === 0 && preset === value && 'is-active',
              )}
            >
              {formatAmount(value)}
            </button>
          ))}
        </div>

        <label className="mt-3 block">
          <span className="text-[11px] font-semibold uppercase tracking-wide text-text-muted">
            {s.customAmount}
          </span>
          <input
            type="text"
            inputMode="numeric"
            autoComplete="off"
            maxLength={15}
            value={customAmount}
            placeholder={s.customPlaceholder}
            onChange={(e) => setCustomAmount(e.target.value.replace(/[^\d.,\s]/g, ''))}
            className="mp-input mt-1 w-full tabular-nums"
          />
        </label>

        <div className="mt-4 space-y-2">
          <CopyRow label={s.bank} value={VIETQR_BANK_NAME} s={s} />
          <CopyRow label={s.accountNo} value={VIETQR_ACCOUNT_NO} mono s={s} />
          <CopyRow label={s.accountName} value={VIETQR_ACCOUNT_NAME} s={s} />
          <CopyRow label={s.transferNote} value={VIETQR_TRANSFER_NOTE} s={s} />
        </div>

        <div className="mt-4 flex flex-wrap gap-2">
          <button type="button" onClick={() => openAuthorLink(ZALO_URL)} className="mp-btn mp-btn-sm">
            <MessageCircle className="h-3.5 w-3.5" />
            <span>{s.zalo}</span>
          </button>
          {DISCORD_URL !== '' && (
            <button
              type="button"
              onClick={() => openAuthorLink(DISCORD_URL)}
              className="mp-btn mp-btn-sm"
            >
              <MessageCircle className="h-3.5 w-3.5" />
              <span>{s.discord}</span>
            </button>
          )}
          <button type="button" onClick={() => openAuthorLink(GITHUB_URL)} className="mp-btn mp-btn-sm">
            <Github className="h-3.5 w-3.5" />
            <span>{s.github}</span>
          </button>
          <button
            type="button"
            onClick={() => openAuthorLink(SUPPORT_PAGE_URL)}
            className="mp-btn mp-btn-sm"
          >
            <Heart className="h-3.5 w-3.5" />
            <span>{s.supportPage}</span>
            <ExternalLink className="h-3.5 w-3.5" />
          </button>
        </div>
      </div>
    </div>
  );
}

function AuthorSupportModal({ open, onClose }: { open: boolean; onClose: () => void }) {
  const { s } = useSupportStrings();
  const panelRef = useRef<HTMLDivElement>(null);
  const closeBtnRef = useRef<HTMLButtonElement>(null);

  useModalFocusTrap({
    active: open,
    containerRef: panelRef,
    initialFocusRef: closeBtnRef,
    onEscape: onClose,
  });

  if (!open) return null;

  return (
    <ModalPortal>
      <div
        data-mp-blocking-modal="true"
        className="fixed inset-x-0 bottom-0 top-[var(--mp-titlebar-height,0px)] z-[155] flex items-center justify-center p-4"
        style={{ backgroundColor: 'var(--color-backdrop, rgba(15, 23, 42, 0.36))' }}
        onMouseDown={(event) => {
          if (event.target === event.currentTarget) onClose();
        }}
      >
        <div
          ref={panelRef}
          role="dialog"
          aria-modal="true"
          aria-label={s.title}
          style={{ '--mp-dialog-width': '640px' } as React.CSSProperties}
          className="mp-dialog-panel mxu-overlay-surface gz-support-dialog flex max-h-full flex-col overflow-hidden"
          onMouseDown={(event) => event.stopPropagation()}
        >
          <div className="gz-support-hero flex items-start justify-between gap-4 px-6 py-5">
            <div className="min-w-0">
              <h3 className="flex items-center gap-2 text-lg font-extrabold text-text-primary">
                <span className="gz-heart-badge" aria-hidden="true">
                  <Heart className="h-4 w-4" fill="currentColor" />
                </span>
                {s.title}
              </h3>
              <p className="mt-1.5 text-[13px] leading-5 text-text-secondary">{s.subtitle}</p>
            </div>
            <button
              type="button"
              ref={closeBtnRef}
              onClick={onClose}
              aria-label={s.close}
              title={s.close}
              className="mp-icon-btn shrink-0"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
          <div className="min-h-0 flex-1 overflow-y-auto px-6 py-5">
            <AuthorSupportPanel />
          </div>
        </div>
      </div>
    </ModalPortal>
  );
}

/** Nút gradient cố định ở sidebar — luôn thấy, bấm mở modal QR. */
export function AuthorSupportButton({ className }: { className?: string }) {
  const { s } = useSupportStrings();
  const [open, setOpen] = useState(false);

  return (
    <>
      <button
        type="button"
        onClick={() => setOpen(true)}
        className={clsx('gz-support-btn', className)}
        title={s.supportAuthor}
        data-testid="author-support-button"
      >
        <Heart className="h-4 w-4 shrink-0" fill="currentColor" aria-hidden="true" />
        <span className="min-w-0 truncate">{s.supportAuthor}</span>
      </button>
      <AuthorSupportModal open={open} onClose={() => setOpen(false)} />
    </>
  );
}

/** Mục Ủng hộ tác giả trong Settings/About — cùng panel với modal sidebar. */
export function AuthorSupportSection() {
  const { s } = useSupportStrings();

  return (
    <div className="mp-card gz-support-card">
      <div className="gz-support-hero px-6 py-5">
        <h3 className="flex items-center gap-2 text-base font-extrabold text-text-primary">
          <span className="gz-heart-badge" aria-hidden="true">
            <Heart className="h-4 w-4" fill="currentColor" />
          </span>
          {s.title}
        </h3>
        <p className="mt-1.5 text-[13px] leading-5 text-text-secondary">{s.subtitle}</p>
      </div>
      <div className="px-6 py-5">
        <AuthorSupportPanel />
      </div>
    </div>
  );
}
