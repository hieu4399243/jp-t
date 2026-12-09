import { toKatakana } from '../data/kana';
import { fold } from './text';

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

// ─── Tự điền nghĩa tiếng Việt (danh sách từ, chế độ ẩn nghĩa) ───────────────

/** Bỏ dấu, dấu câu, khoảng trắng thừa: "Học sinh." → "hoc sinh". */
function cleanVi(text: string): string {
  return fold(text)
    .replace(/[.!?…"“”'‘’~～:]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

/** Các nghĩa được chấp nhận: cả câu nghĩa, từng nghĩa ngăn bởi , ; / và từng nghĩa có hoặc bỏ phần trong ngoặc. */
function meaningParts(meaning: string): string[] {
  const out = new Set<string>();
  for (const raw of [meaning, ...meaning.split(/[,;/]/)]) {
    const withParen = cleanVi(raw.replace(/[()]/g, ' '));
    const noParen = cleanVi(raw.replace(/\([^)]*\)/g, ' '));
    if (withParen) out.add(withParen);
    if (noParen) out.add(noParen);
  }
  return [...out];
}

/**
 * Chấm nghĩa người học tự gõ, dễ tính: không cần dấu, gõ một trong các nghĩa là đúng,
 * thiếu hoặc thừa một ít chữ vẫn tính đúng; có chung một chữ thì là gần đúng.
 */
export function checkMeaning(input: string, meaning: string): TypedResult {
  const given = cleanVi(input);
  if (!given) return 'wrong';
  const parts = meaningParts(meaning);
  if (parts.includes(given)) return 'correct';
  const typed = given.split(' ');
  for (const p of parts) {
    const words = p.split(' ');
    const shared = typed.filter((x) => words.includes(x)).length;
    // Gõ đủ các chữ của nghĩa, thừa nhiều nhất một chữ: "cai gi vay" ≈ "cai gi".
    if (shared === words.length && typed.length <= words.length + 1) return 'correct';
    // Gõ thiếu nhưng đủ phần lớn: "viet nam" ≈ "nuoc viet nam".
    if (shared === typed.length && typed.length >= Math.ceil(words.length * 0.6)) return 'correct';
  }
  const all = new Set(parts.flatMap((p) => p.split(' ')).filter((x) => x.length >= 2));
  return typed.some((x) => x.length >= 2 && all.has(x)) ? 'close' : 'wrong';
}
