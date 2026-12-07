import { toKatakana } from '../data/kana';

const macrons: Record<string, string> = { ā: 'aa', ī: 'ii', ū: 'uu', ē: 'ei', ō: 'ou', â: 'aa', î: 'ii', û: 'uu', ê: 'ei', ô: 'ou' };

/** Chuẩn hoá romaji: chữ thường, bỏ dấu cách/gạch, đổi trường âm có dấu thành 2 chữ. */
export function normalizeRomaji(text: string): string {
  return text
    .toLowerCase()
    .replace(/[āīūēōâîûêô]/g, (c) => macrons[c])
    .replace(/[\s\-'’.]/g, '');
}

/** Bỏ trường âm để so sánh "dễ tính": tokyo ≈ toukyou, ookii ≈ okii. */
function relaxLongVowels(romaji: string): string {
  return romaji.replace(/ou/g, 'o').replace(/oo/g, 'o').replace(/uu/g, 'u').replace(/ii/g, 'i').replace(/aa/g, 'a').replace(/ee/g, 'e');
}

function normalizeKana(text: string): string {
  return toKatakana(text.replace(/[\s　。、]/g, ''));
}

export type TypedResult = 'correct' | 'close' | 'wrong';

export function checkReading(input: string, kana: string, romaji: string): TypedResult {
  const raw = input.trim();
  if (!raw) return 'wrong';
  if (normalizeKana(raw) === normalizeKana(kana)) return 'correct';
  const given = normalizeRomaji(raw);
  const expected = normalizeRomaji(romaji);
  if (given === expected) return 'correct';
  if (relaxLongVowels(given) === relaxLongVowels(expected)) return 'close';
  return 'wrong';
}
