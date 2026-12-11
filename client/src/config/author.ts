/**
 * Thông tin tác giả / thương hiệu GumballZ — nguồn duy nhất cho mọi bề mặt
 * hiển thị (sidebar, Settings/About, modal ủng hộ). Sửa ở đây, không sửa
 * rải rác trong component.
 */

export const AUTHOR_NAME = 'Nguyễn Quốc Hưng';
export const BRAND = 'GumballZ Petit Planet Assistant';

export const GITHUB_URL = 'https://github.com/nughnguyen/GumballZ-Petit-Planet-Assistant';
export const ZALO_URL = 'https://zalo.me/0388205003';
/**
 * TODO(tác giả): dán link mời Discord thật vào đây khi có.
 * Để rỗng thì nút Discord KHÔNG render ở bất cứ đâu — tuyệt đối không
 * bịa link placeholder trông như link thật.
 */
export const DISCORD_URL = '';
export const SUPPORT_PAGE_URL = 'https://zypage.com/gumballz';

/** VietQR — tài khoản nhận ủng hộ (thông tin tác giả đã công khai trong tool của mình). */
export const VIETQR_BANK_CODE = 'OCB';
export const VIETQR_BANK_NAME = 'OCB';
export const VIETQR_ACCOUNT_NO = '0388205003';
export const VIETQR_ACCOUNT_NAME = 'NGUYEN QUOC HUNG';
export const VIETQR_TRANSFER_NOTE = 'Ung Ho GumballZ Petit';

/** Mức ủng hộ gợi ý (VNĐ). Người dùng vẫn nhập được số tiền tùy chọn. */
export const SUPPORT_AMOUNT_PRESETS = [20_000, 50_000, 100_000] as const;

/**
 * URL ảnh QR động của VietQR (img.vietqr.io): quét bằng app ngân hàng sẽ
 * điền sẵn số tài khoản, số tiền (nếu có) và nội dung chuyển khoản.
 * amount <= 0 / undefined => QR không khóa số tiền, người quét tự nhập.
 */
export function buildVietQrUrl(amount?: number): string {
  const base = `https://img.vietqr.io/image/${VIETQR_BANK_CODE}-${VIETQR_ACCOUNT_NO}-compact2.png`;
  const params = new URLSearchParams({
    addInfo: VIETQR_TRANSFER_NOTE,
    accountName: VIETQR_ACCOUNT_NAME,
  });
  if (amount !== undefined && Number.isFinite(amount) && amount > 0) {
    params.set('amount', String(Math.round(amount)));
  }
  return `${base}?${params.toString()}`;
}
