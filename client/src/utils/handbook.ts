export interface HandbookNames {
  /** Khóa tra cứu/tìm kiếm tiếng Trung gốc — không render ra giao diện. */
  'zh-CN': string;
  'zh-TW': string;
  en: string;
  vi: string;
}

/**
 * Tên hiển thị sổ tay: tiếng Việt khi ngôn ngữ là vi, còn lại tiếng Anh.
 * Không bao giờ fallback sang tiếng Trung.
 */
export function handbookName(names: HandbookNames, language: string): string {
  if (language.toLowerCase().startsWith('vi')) return names.vi || names.en;
  return names.en || names.vi;
}

export function matchesHandbookQuery(query: string, ...values: (string | undefined)[]): boolean {
  const needle = query.normalize('NFKC').trim().toLowerCase();
  return values.some((value) => value?.normalize('NFKC').toLowerCase().includes(needle));
}

export function matchesProgress(mode: 'all' | 'missing' | 'owned', owned: boolean): boolean {
  return mode === 'all' || (mode === 'owned' ? owned : !owned);
}

export function readKnownProgress<T extends string | number>(key: string, ids: ReadonlySet<T>): Set<T> {
  try {
    const stored: unknown = JSON.parse(localStorage.getItem(key) ?? '[]');
    if (Array.isArray(stored)) return new Set(stored.filter((id): id is T => ids.has(id)));
  } catch {
    // The in-memory catalog remains usable with unavailable or malformed storage.
  }
  return new Set();
}

export function daysUntilBirthday(month: number, day: number, today = new Date()): number {
  const year = today.getFullYear();
  const currentDay = Date.UTC(year, today.getMonth(), today.getDate());
  // Honor February 29 on the next leap year, using local calendar dates for the comparison.
  for (let offset = 0; offset <= 8; offset++) {
    const birthday = new Date(Date.UTC(year + offset, month - 1, day));
    if (birthday.getUTCMonth() === month - 1 && birthday.getTime() >= currentDay) {
      return (birthday.getTime() - currentDay) / 86_400_000;
    }
  }
  return 0;
}
