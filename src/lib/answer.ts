import { toKatakana } from '../data/kana';

const macrons: Record<string, string> = { ā: 'aa', ī: 'ii', ū: 'uu', ē: 'ei', ō: 'ou', â: 'aa', î: 'ii', û: 'uu', ê: 'ei', ô: 'ou' };

/** Chuẩn hoá romaji: chữ thường, bỏ dấu cách/gạch, đổi trường âm có dấu thành 2 chữ. */
export function normalizeRomaji(text: string): string {
  return text
    .toLowerCase()
    .replace(/[āīūēōâîûêô]/g, (c) => macrons[c])
    .replace(/[\s\-'’.~]/g, '');
}

/** Bỏ trường âm để so sánh "dễ tính": tokyo ≈ toukyou, ookii ≈ okii. */
export function relaxLongVowels(romaji: string): string {
  return romaji.replace(/ou/g, 'o').replace(/oo/g, 'o').replace(/uu/g, 'u').replace(/ii/g, 'i').replace(/aa/g, 'a').replace(/ee/g, 'e');
}

export function normalizeKana(text: string): string {
  return toKatakana(text.replace(/[\s　。、～〜]/g, ''));
}

export type TypedResult = 'correct' | 'close' | 'wrong';

function checkOne(raw: string, kana: string, romaji: string): TypedResult {
  if (normalizeKana(raw) === normalizeKana(kana)) return 'correct';
  const given = normalizeRomaji(raw);
  const expected = normalizeRomaji(romaji);
  if (given === expected) return 'correct';
  if (relaxLongVowels(given) === relaxLongVowels(expected)) return 'close';
  return 'wrong';
}

/** Chấm cách đọc gõ vào. Từ có nhiều cách đọc ("なん/なに") thì gõ một cách bất kỳ là đúng. */
export function checkReading(input: string, kana: string, romaji: string): TypedResult {
  const raw = input.trim();
  if (!raw) return 'wrong';
  const kanas = kana.split('/');
  const romajis = romaji.split('/');
  let best: TypedResult = 'wrong';
  kanas.forEach((k, i) => {
    const r = checkOne(raw, k.trim(), (romajis[i] ?? romajis[0]).trim());
    if (r === 'correct' || (r === 'close' && best === 'wrong')) best = r;
  });
  return best;
}
