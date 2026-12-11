// Test stub: no i18next/react dependency in the Node harness.
const i18n = {
  language: 'vi-VN',
  t: (key: string) => key,
  changeLanguage: async (_lang: string) => {},
  on: (_event: string, _cb: unknown) => {},
  off: (_event: string, _cb: unknown) => {},
};

export default i18n;
export const getInterfaceLangKey = (): string => 'vi_vn';
export const setLanguage = async (_lang: string): Promise<void> => {};
export const normalizeLanguage = (lang: string | null | undefined): 'vi-VN' | 'en-US' =>
  (lang ?? '').toLowerCase().startsWith('en') ? 'en-US' : 'vi-VN';
export const normalizeLanguagePreference = (
  pref: string | null | undefined,
): 'system' | 'vi-VN' | 'en-US' => (pref === 'system' ? 'system' : normalizeLanguage(pref));
