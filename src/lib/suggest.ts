/**
 * Gợi ý từ khi thêm từ vào sổ tay: gõ cách đọc (kana hoặc romaji), chữ Hán, hoặc nghĩa tiếng Việt
 * thì tìm trong từ vựng và từ ví dụ của chữ Hán ở mọi cấp.
 */
import { ownSets } from '../data/level';
import type { Level } from '../data/types';
import { normalizeKana, normalizeRomaji, relaxLongVowels } from './answer';
import { toRomaji } from './romaji';
import { fold } from './text';

export interface Suggestion {
  /** Khoá duy nhất trong danh sách gợi ý */
  key: string;
  word: string;
  kana: string;
  meaning: string;
  /** Mã từ vựng gốc ("n5:danh-tu-12"); từ ví dụ của chữ Hán thì không có */
  id?: string;
  /** Nơi có từ, ví dụ "N5 · Danh từ", "N5 · Chữ Hán 学" */
  from: string;
}

interface Entry extends Suggestion {
  /** 0: từ vựng; 1: bảng số đếm, từ ví dụ chữ Hán (xếp sau) */
  rank: number;
  words: string[];
  kanas: string[];
  romajis: string[];
  meaningFolded: string;
}

/** jp: ô Từ hoặc Cách đọc (gõ chữ Hán, kana hoặc romaji) · meaning: ô Nghĩa tiếng Việt */
export type SuggestField = 'jp' | 'meaning';

const hasKana = /[ぁ-ゖァ-ヺ]/;
const hasKanji = /[一-鿿々]/;
const isLatin = /^[a-z\s\-'’.~āīūēōâîûêô]+$/i;

function entry(base: Suggestion, rank: number): Entry {
  const readings = base.kana
    .split('/')
    .map((k) => k.trim())
    .filter(Boolean);
  return {
    ...base,
    rank,
    words: base.word.split('/').map((w) => w.trim()),
    kanas: readings.map(normalizeKana),
    romajis: readings.map((k) => normalizeRomaji(toRomaji(k))),
    meaningFolded: fold(base.meaning),
  };
}

export function buildIndex(levels: Level[]): Entry[] {
  const out: Entry[] = [];
  const seen = new Set<string>();
  const add = (e: Entry) => {
    const key = `${e.word}|${e.kanas.join('/')}`;
    if (seen.has(key)) return;
    seen.add(key);
    out.push(e);
  };
  for (const level of levels)
    for (const set of ownSets(level))
      for (const w of set.words)
        add(
          entry(
            { key: w.id, word: w.word, kana: w.kana, meaning: w.meaning, id: w.id, from: `${level.label} · ${set.title}` },
            set.readingOnly ? 1 : 0,
          ),
        );
  for (const level of levels)
    for (const k of level.kanji)
      k.words.forEach((kw, i) =>
        add(entry({ key: `${k.id}-${i}`, word: kw.word, kana: kw.kana, meaning: kw.meaning, from: `${level.label} · Chữ Hán ${k.char}` }, 1)),
      );
  return out;
}

/** Điểm khớp: 0 trùng hẳn, 1 khớp phần đầu, 2 khớp lỏng hơn; null là không khớp. */
function scoreJp(e: Entry, q: string): number | null {
  if (hasKanji.test(q)) {
    if (e.words.includes(q)) return 0;
    if (e.words.some((w) => w.startsWith(q))) return 1;
    return e.words.some((w) => w.includes(q)) ? 2 : null;
  }
  if (hasKana.test(q)) {
    const k = normalizeKana(q);
    if (e.kanas.includes(k)) return 0;
    return e.kanas.some((x) => x.startsWith(k)) ? 1 : null;
  }
  if (isLatin.test(q)) {
    const r = normalizeRomaji(q);
    if (r.length < 2) return null;
    if (e.romajis.includes(r)) return 0;
    if (e.romajis.some((x) => x.startsWith(r))) return 1;
    // Gõ thiếu hoặc thừa trường âm: tokyo ≈ toukyou.
    const relaxed = relaxLongVowels(r);
    return e.romajis.some((x) => relaxLongVowels(x).startsWith(relaxed)) ? 2 : null;
  }
  return null;
}

function scoreMeaning(e: Entry, q: string): number | null {
  const f = fold(q.trim());
  if (f.length < 2) return null;
  const parts = e.meaningFolded.split(/[,;/()]/).map((p) => p.trim());
  if (parts.includes(f)) return 0;
  if (parts.some((p) => p.startsWith(f))) return 1;
  return e.meaningFolded.includes(f) ? 2 : null;
}

export function suggest(index: Entry[], field: SuggestField, query: string, limit = 8): Suggestion[] {
  const q = query.trim();
  if (!q) return [];
  const score = field === 'jp' ? scoreJp : scoreMeaning;
  const hits: { e: Entry; s: number; i: number }[] = [];
  index.forEach((e, i) => {
    const s = score(e, q);
    if (s !== null) hits.push({ e, s, i });
  });
  hits.sort((a, b) => a.s - b.s || a.e.rank - b.e.rank || a.e.kana.length - b.e.kana.length || a.i - b.i);
  return hits.slice(0, limit).map(({ e }) => ({ key: e.key, word: e.word, kana: e.kana, meaning: e.meaning, id: e.id, from: e.from }));
}
