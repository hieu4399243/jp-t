import { toKatakana } from '../data/kana';
import { toRomaji } from './romaji';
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

// ─── Tự điền âm Hán Việt, On, Kun (danh sách chữ Hán) ───────────────────────

/** Chữ Hán Việt viết thường, dấu dựng sẵn (gõ kiểu tổ hợp hay dựng sẵn đều như nhau). */
function cleanHanviet(text: string): string {
  return text.normalize('NFC').toLowerCase().replace(/\s+/g, ' ').trim();
}

/**
 * Chấm âm Hán Việt: gõ đúng cả dấu là đúng, chỉ sai dấu là gần đúng (NHẤT 一 và NHẬT 日 khác nhau ở dấu).
 * Chữ có hai âm ("TRUYỀN, TRUYỆN") gõ một âm là đủ.
 */
export function checkHanviet(input: string, hanviet: string): TypedResult {
  const given = cleanHanviet(input);
  if (!given) return 'wrong';
  const options = hanviet.split(/[,/]/).map(cleanHanviet).filter(Boolean);
  if (options.includes(given)) return 'correct';
  return options.some((o) => fold(o) === fold(given)) ? 'close' : 'wrong';
}

/** Các âm người học gõ, ngăn bởi dấu phẩy, 、, /, ; hoặc khoảng trắng. */
function readingTokens(input: string): string[] {
  return input
    .split(/[,，、/;；\s　]+/)
    .map((t) => t.replace(/[・･.\-－]/g, ''))
    .filter(Boolean);
}

/** Dạng chấp nhận của một âm: "うご・く" gõ うごく (cả đuôi okurigana) hoặc phần gốc うご. */
function readingForms(reading: string): string[] {
  const clean = reading.replace(/[-－（）()]/g, '');
  return [...new Set([clean.replace(/・/g, ''), clean.split('・')[0]])].filter(Boolean);
}

export interface ReadingResult {
  result: TypedResult;
  /** Số âm đã gõ đúng (kể cả gần đúng) trên tổng số âm */
  matched: number;
  total: number;
  /** Các âm chưa gõ, theo cách viết trong sách */
  missing: string[];
  /** Số âm gõ vào không khớp âm nào */
  stray: number;
}

/**
 * Chấm âm On hoặc Kun: gõ kana (hiragana hay katakana đều được) hoặc romaji, nhiều âm ngăn bởi dấu phẩy, thứ tự tuỳ ý.
 * Đúng: gõ đủ mọi âm, không gõ âm sai. Gần đúng: gõ được một phần, hoặc thiếu trường âm (kyu ≈ kyuu). Sai: không âm nào khớp.
 */
export function checkReadings(input: string, readings: string[]): ReadingResult {
  const typed = readingTokens(input);
  const best = readings.map((): TypedResult | null => null);
  let stray = 0;
  for (const t of typed) {
    let hit = false;
    readings.forEach((r, i) => {
      for (const f of readingForms(r)) {
        const res = checkReading(t, f, toRomaji(f));
        if (res === 'wrong') continue;
        hit = true;
        if (res === 'correct' || best[i] === null) best[i] = res;
      }
    });
    if (!hit) stray++;
  }
  const matched = best.filter((b) => b !== null).length;
  const missing = readings.filter((_, i) => best[i] === null);
  let result: TypedResult = 'wrong';
  if (matched === readings.length && stray === 0 && best.every((b) => b === 'correct')) result = 'correct';
  else if (matched > 0) result = 'close';
  return { result, matched, total: readings.length, missing, stray };
}
