import i18n from 'i18next';
import { initReactI18next } from 'react-i18next';
import viVN from './locales/vi-VN';
import enUS from './locales/en-US';

/**
 * Ngôn ngữ được hỗ trợ — chỉ tiếng Việt (mặc định) và tiếng Anh.
 * - key: mã ngôn ngữ giao diện (BCP 47)
 * - interfaceKey: khóa ngôn ngữ trong interface.json (giao thức ProjectInterface V2)
 */
export const SUPPORTED_LANGUAGES = {
  'vi-VN': { interfaceKey: 'vi_vn' },
  'en-US': { interfaceKey: 'en_us' },
} as const;

export type SupportedLanguage = keyof typeof SUPPORTED_LANGUAGES;
export type LanguagePreference = SupportedLanguage | 'system';

/** Ngôn ngữ mặc định khi chưa có lựa chọn đã lưu. */
export const DEFAULT_LANGUAGE: SupportedLanguage = 'vi-VN';

/** Lấy danh sách mọi ngôn ngữ được hỗ trợ */
export const getSupportedLanguages = (): SupportedLanguage[] => {
  return Object.keys(SUPPORTED_LANGUAGES) as SupportedLanguage[];
};

/**
 * Suy ra ngôn ngữ từ hệ thống/trình duyệt (chỉ dùng khi người dùng chọn "system").
 * Tiếng Việt -> vi-VN, tiếng Anh -> en-US, còn lại mặc định tiếng Việt.
 */
export const detectSystemLanguage = (): SupportedLanguage => {
  const candidates: string[] = [];

  if (typeof navigator !== 'undefined') {
    if (Array.isArray(navigator.languages)) candidates.push(...navigator.languages);
    if (navigator.language) candidates.push(navigator.language);
  }

  for (const c of candidates) {
    if (c in SUPPORTED_LANGUAGES) return c as SupportedLanguage;
    const prefix = c.split('-')[0].toLowerCase();
    if (prefix === 'vi') return 'vi-VN';
    if (prefix === 'en') return 'en-US';
  }

  return DEFAULT_LANGUAGE;
};

/** Chuẩn hóa một mã ngôn ngữ bất kỳ (kể cả giá trị cũ zh/ja/ko) về ngôn ngữ hỗ trợ. */
export const normalizeLanguage = (lang: string | null | undefined): SupportedLanguage => {
  if (lang && lang in SUPPORTED_LANGUAGES) return lang as SupportedLanguage;
  if (lang?.toLowerCase().startsWith('en')) return 'en-US';
  return DEFAULT_LANGUAGE;
};

/** Phân giải lựa chọn ngôn ngữ thành ngôn ngữ thực tế đang dùng */
export const resolveLanguagePreference = (pref: LanguagePreference | string): SupportedLanguage => {
  if (pref === 'system') return detectSystemLanguage();
  return normalizeLanguage(pref);
};

/** Lấy khóa ngôn ngữ của interface.json (cho phần quốc tế hóa ProjectInterface) */
export const getInterfaceLangKey = (lang: LanguagePreference | string): string => {
  const resolved = resolveLanguagePreference(lang);
  return SUPPORTED_LANGUAGES[resolved].interfaceKey;
};

/** Đọc lựa chọn ngôn ngữ đã lưu (có thể là system); giá trị cũ không còn hỗ trợ -> null */
export const getStoredLanguagePreference = (): LanguagePreference | null => {
  const stored = localStorage.getItem('mxu-language');
  if (!stored) return null;
  if (stored === 'system') return 'system';
  if (stored in SUPPORTED_LANGUAGES) return stored as SupportedLanguage;
  return null;
};

const resources = {
  'vi-VN': { translation: viVN },
  'en-US': { translation: enUS },
};

// Mặc định tiếng Việt; chỉ đổi khi người dùng đã chọn ngôn ngữ khác.
const getInitialLanguage = (): SupportedLanguage => {
  const storedPref = getStoredLanguagePreference();
  if (storedPref) return resolveLanguagePreference(storedPref);
  return DEFAULT_LANGUAGE;
};

i18n.use(initReactI18next).init({
  resources,
  lng: getInitialLanguage(),
  fallbackLng: 'vi-VN',
  interpolation: {
    escapeValue: false,
  },
});

/** Chuẩn hóa lựa chọn đã lưu (kể cả mã cũ zh/ja/ko) về lựa chọn còn hỗ trợ. */
export const normalizeLanguagePreference = (
  pref: string | null | undefined,
): LanguagePreference => {
  if (pref === 'system') return 'system';
  return normalizeLanguage(pref);
};

export const setLanguage = (pref: LanguagePreference) => {
  const resolved = resolveLanguagePreference(pref);
  i18n.changeLanguage(resolved);
  localStorage.setItem('mxu-language', pref);
};

export default i18n;
