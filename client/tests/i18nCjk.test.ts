import { readdirSync, readFileSync, statSync } from 'node:fs';
import { join, relative } from 'node:path';
import { expect, it } from 'vitest';

/**
 * Quét CJK cho phần hiển thị: app chỉ có vi-VN (mặc định) + en-US, tuyệt đối
 * không chữ Trung hiển thị (gồm fallback t(), toast/log hiển thị, dữ liệu sổ tay).
 *
 * Ngoại lệ duy nhất: khóa tra cứu nội bộ/OCR khớp UI game tiếng Trung, không
 * bao giờ render trực tiếp (hiển thị qua bảng vi/en tương ứng):
 * - cuisineRecipes.ts / cuisineRecipesEn.ts / cuisineRecipesVi.ts: khóa món/ô/tag zh
 * - handbookText.ts: khóa chuỗi zh -> vi/en
 * - cropPlantingData.ts / cropPlanting.ts: khóa cây/mutant/phân bón zh (cropDisplay)
 * - fishRarity.ts / fishNames.ts: khóa tên cá OCR zh
 * - flowerHybrid.ts: khóa icon/wiki hoa zh
 * - materialPrices.ts: tên nguyên liệu zh từ JSON là khóa tra cứu (materialNames)
 * - cropDisplay.ts: khóa zh -> vi/en
 * - aggregatorIcons.ts / handbookIcons.ts: khóa icon zh
 * - handbookNeighbors.ts / handbookFlowers.ts / handbookCooking.ts: khóa khớp dữ liệu zh
 * - aggregatorService.ts: khóa cây/đơn vị zh của feed aggregator
 * - richText.ts / notificationText.ts: regex + ví dụ trong comment, không phải chuỗi hiển thị
 * Comment tiếng Trung không hiển thị nên bị loại trước khi quét.
 */
const ROOT = join(__dirname, '..', '..');
const CJK = /[\u3400-\u9fff\uf900-\ufaff]/;

const EXEMPT_FILES = new Set([
  'client/src/utils/cuisineRecipes.ts',
  'client/src/utils/cuisineRecipesEn.ts',
  'client/src/utils/cuisineRecipesVi.ts',
  'client/src/utils/handbookText.ts',
  'client/src/utils/cropPlantingData.ts',
  'client/src/utils/cropPlanting.ts',
  'client/src/utils/fishRarity.ts',
  'client/src/utils/fishNames.ts',
  'client/src/utils/flowerHybrid.ts',
  'client/src/utils/materialPrices.ts',
  'client/src/utils/cropDisplay.ts',
  'client/src/components/aggregator/aggregatorIcons.ts',
  'client/src/utils/handbookIcons.ts',
  'client/src/utils/handbookNeighbors.ts',
  'client/src/utils/handbookFlowers.ts',
  'client/src/utils/handbookCooking.ts',
  'client/src/services/aggregatorService.ts',
  'client/src/utils/richText.ts',
  'client/src/utils/notificationText.ts',
]);

// Khóa khớp dữ liệu/backend nằm trong file hiển thị, không render.
const EXEMPT_LITERALS = new Set([
  "'小麦'", "'碎钱'", "'雏菊'", "'月季'", "'百合'", "'向日葵'", "'帝王花'", "'朱顶红'",
  "'变异红'", "'設定'", "'配置'", "'星实置业之礼'", "'芳馨赠礼'", "'虹迹赠礼'",
  "'共鸣水晶'", "'启示水晶'", "'喜爱'", "'好感'", "'反感'", "'高手'", "'番茄'",
  "'金黄突额隆头鱼'", "'草鱼'",
]);

function stripComments(src: string): string {
  const out: string[] = [];
  let i = 0;
  let state: string | null = null;
  while (i < src.length) {
    const c = src[i];
    const next = src[i + 1] ?? '';
    if (state === null) {
      if (c === '/' && next === '*') {
        const end = src.indexOf('*/', i + 2);
        const j = end < 0 ? src.length : end + 2;
        out.push(src.slice(i, j).replace(/[^\n]/g, ' '));
        i = j;
        continue;
      }
      if (c === '/' && next === '/') {
        const end = src.indexOf('\n', i);
        const j = end < 0 ? src.length : end;
        out.push(' '.repeat(j - i));
        i = j;
        continue;
      }
      if (c === "'" || c === '"' || c === '`') state = c;
      out.push(c);
      i += 1;
    } else {
      out.push(c);
      if (c === '\\' && i + 1 < src.length) {
        out.push(src[i + 1]);
        i += 2;
        continue;
      }
      if (c === state) state = null;
      i += 1;
    }
  }
  return out.join('');
}

function walk(dir: string): string[] {
  return readdirSync(dir).flatMap((name) => {
    const path = join(dir, name);
    if (statSync(path).isDirectory()) {
      return name === 'locales' ? [] : walk(path);
    }
    return /\.(ts|tsx)$/.test(name) ? [path] : [];
  });
}

it('client/src display strings contain no CJK outside internal lookup keys', () => {
  const hits: string[] = [];
  for (const file of walk(join(ROOT, 'client/src'))) {
    const rel = relative(ROOT, file).split('\\').join('/');
    if (EXEMPT_FILES.has(rel)) continue;
    const code = stripComments(readFileSync(file, 'utf-8'));
    const literals = code.match(/'(?:[^'\\\n]|\\.)*'|"(?:[^"\\\n]|\\.)*"|`(?:[^`\\]|\\.)*`/g) ?? [];
    for (const literal of literals) {
      // Khóa khớp sở thích hàng xóm trong template, phần hiển thị qua handbookText.
      if (CJK.test(literal) && !EXEMPT_LITERALS.has(literal) && !literal.includes("endsWith('高手')")) {
        hits.push(`${rel}: ${literal.slice(0, 120)}`);
      }
    }
    for (const match of code.matchAll(/>([^<>{}]+)</g)) {
      if (CJK.test(match[1])) hits.push(`${rel}: JSX ${match[1].trim().slice(0, 120)}`);
    }
  }
  expect(hits).toEqual([]);
});

it('resource/i18n contains only vi_vn + en_us without CJK', () => {
  const files = readdirSync(join(ROOT, 'resource/i18n')).sort();
  expect(files).toEqual(['en_us.json', 'vi_vn.json']);
  for (const file of files) {
    const data = JSON.parse(readFileSync(join(ROOT, 'resource/i18n', file), 'utf-8')) as Record<string, string>;
    expect(Object.values(data).filter((value) => CJK.test(value))).toEqual([]);
  }
});

it('interface.json languages are exactly vi_vn + en_us', () => {
  const iface = JSON.parse(readFileSync(join(ROOT, 'interface.json'), 'utf-8')) as {
    languages: Record<string, string>;
  };
  expect(Object.keys(iface.languages).sort()).toEqual(['en_us', 'vi_vn']);
});
