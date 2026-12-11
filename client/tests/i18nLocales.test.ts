import { expect, it } from 'vitest';

import enUS from '@/i18n/locales/en-US';
import viVN from '@/i18n/locales/vi-VN';

type Locale = { [key: string]: string | Locale };

function collectPlaceholders(locale: Locale, prefix = ''): Record<string, string[]> {
  return Object.fromEntries(Object.entries(locale).flatMap(([key, value]) => {
    const path = prefix ? prefix + '.' + key : key;
    if (typeof value === 'string') {
      const placeholders = Array.from(value.matchAll(/\{\{\s*([^{}]+?)\s*\}\}/g), (match) => match[1]);
      return [[path, placeholders.sort()]];
    }
    return Object.entries(collectPlaceholders(value, path));
  }));
}

function collectStrings(locale: Locale): string[] {
  return Object.values(locale).flatMap((value) =>
    typeof value === 'string' ? [value] : collectStrings(value),
  );
}

const reference = collectPlaceholders(viVN);

it('en-US matches the vi-VN translation keys and interpolation placeholders', () => {
  expect(collectPlaceholders(enUS)).toEqual(reference);
});

it('vi-VN and en-US contain no CJK characters', () => {
  const cjk = /[\u3400-\u9fff\uf900-\ufaff]/;
  expect(collectStrings(viVN).filter((value) => cjk.test(value))).toEqual([]);
  expect(collectStrings(enUS).filter((value) => cjk.test(value))).toEqual([]);
});
