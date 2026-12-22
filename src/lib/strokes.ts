import { useEffect, useState } from 'react';
import partsIndex from '../data/kanji-parts.json';
import type { Kanji } from '../data/types';
import { sample, shuffle } from './random';

/**
 * Nét viết và thành phần của chữ Hán, chuyển từ KanjiVG (http://kanjivg.tagaini.net, CC BY-SA 3.0) bằng scripts/kanjivg.mjs.
 * Số nét và thành phần của mọi chữ gói sẵn trong web (kanji-parts.json); nét viết của từng chữ nằm ở
 * public/kanjivg/<mã hex>.json, chỉ tải khi cần vẽ.
 */

/** Một thành phần trực tiếp của chữ, ví dụ 亻 bên trái của 働. */
export interface KanjiPart {
  /** Thành phần như viết trong chữ (亻) */
  e: string;
  /** Chữ gốc khi thành phần là dạng biến thể (人) */
  o?: string;
  /** Vị trí: left, right, top, bottom, kamae (bao ngoài), nyo, tare... */
  pos?: string;
  /** Có ghi thì đây là bộ thủ của chữ */
  r?: string;
}

export interface StrokeData {
  /** Đường vẽ (thuộc tính d của SVG, khung 109×109) của từng nét, theo thứ tự viết */
  s: string[];
  /** Nét thứ i thuộc thành phần nào (chỉ số trong p), -1 nếu không thuộc thành phần nào */
  c: number[];
  p: KanjiPart[];
  /** Chỗ đặt số thứ tự của từng nét */
  n: ([number, number] | null)[];
}

const index = partsIndex as Record<string, { n: number; p: KanjiPart[] }>;

export const STROKE_SOURCE = { name: 'KanjiVG', url: 'http://kanjivg.tagaini.net', license: 'CC BY-SA 3.0' };

export function strokeCount(char: string): number | undefined {
  return index[char]?.n;
}

export function partsOf(char: string): KanjiPart[] {
  return index[char]?.p ?? [];
}

function hexOf(char: string): string {
  return char.codePointAt(0)!.toString(16).padStart(5, '0');
}

const cache = new Map<string, Promise<StrokeData | null>>();

/** Tải nét viết của một chữ; null nếu không có dữ liệu hoặc không tải được (mất mạng). */
export function loadStrokes(char: string): Promise<StrokeData | null> {
  let p = cache.get(char);
  if (!p) {
    p = fetch(`${import.meta.env.BASE_URL}kanjivg/${hexOf(char)}.json`)
      .then((r) => (r.ok ? (r.json() as Promise<StrokeData>) : null))
      .catch(() => {
        cache.delete(char);
        return null;
      });
    cache.set(char, p);
  }
  return p;
}

/** undefined: đang tải; null: không có dữ liệu. */
export function useStrokes(char: string | undefined): StrokeData | null | undefined {
  const [state, setState] = useState<{ char?: string; data: StrokeData | null | undefined }>({ data: undefined });
  useEffect(() => {
    if (!char || !index[char]) return;
    let alive = true;
    loadStrokes(char).then((data) => alive && setState({ char, data }));
    return () => {
      alive = false;
    };
  }, [char]);
  if (!char || !index[char]) return null;
  return state.char === char ? state.data : undefined;
}

// ─── Bài ghép thành phần ────────────────────────────────────────────────────

/** Hai mảnh trái – phải, hoặc trên – dưới */
export type PairLayout = 'lr' | 'tb';

/** Chữ ghép từ đúng hai mảnh trái – phải hoặc trên – dưới thì mới hỏi được. */
export function pairOf(char: string): PairLayout | null {
  const p = partsOf(char);
  if (p.length !== 2 || p.some((x) => x.e === char)) return null;
  const pos = `${p[0].pos},${p[1].pos}`;
  return pos === 'left,right' ? 'lr' : pos === 'top,bottom' ? 'tb' : null;
}

/** Một mảnh để chọn: thành phần thứ `part` của chữ `char` (vẽ bằng chính nét của chữ đó). */
export interface PieceRef {
  char: string;
  part: number;
  element: string;
}

export interface PartsQuestion {
  key: string;
  kanji: Kanji;
  layout: PairLayout;
  /** Mảnh trái (trên) rồi mảnh phải (dưới) */
  answer: [PieceRef, PieceRef];
  options: PieceRef[];
}

const same = (a: KanjiPart, element: string) => a.e === element || a.o === element;

/**
 * Câu hỏi ghép thành phần: hai mảnh đúng và hai mảnh nhiễu cùng vị trí (một mảnh trái, một mảnh phải),
 * lấy từ chữ trong bộ trước, rồi trong cấp, rồi mọi chữ có dữ liệu.
 */
export function buildPartsQuestions(setKanji: Kanji[], pool: Kanji[], count: number, rand: () => number = Math.random): PartsQuestion[] {
  const all = Object.keys(index);
  return sample(
    setKanji.filter((k) => pairOf(k.char)),
    count,
    rand,
  ).map((k) => {
    const layout = pairOf(k.char)!;
    const parts = partsOf(k.char);
    const answer: [PieceRef, PieceRef] = [
      { char: k.char, part: 0, element: parts[0].e },
      { char: k.char, part: 1, element: parts[1].e },
    ];
    const taken = [parts[0], parts[1]];
    const distractor = (slot: 0 | 1): PieceRef | null => {
      for (const source of [setKanji.map((x) => x.char), pool.map((x) => x.char), all]) {
        for (const ch of shuffle(source, rand)) {
          if (ch === k.char || pairOf(ch) !== layout) continue;
          const piece = partsOf(ch)[slot];
          if (taken.some((t) => same(t, piece.e) || (piece.o && same(t, piece.o)))) continue;
          taken.push(piece);
          return { char: ch, part: slot, element: piece.e };
        }
      }
      return null;
    };
    const extra = [distractor(0), distractor(1)].filter((x): x is PieceRef => x !== null);
    return { key: k.id, kanji: k, layout, answer, options: shuffle([...answer, ...extra], rand) };
  });
}

/** Chọn đúng khi mảnh thứ nhất, thứ hai trùng thành phần của chữ (林: hai mảnh 木 đổi chỗ vẫn đúng). */
export function isPartsCorrect(q: PartsQuestion, picked: PieceRef[]): boolean {
  return picked.length === 2 && picked[0].element === q.answer[0].element && picked[1].element === q.answer[1].element;
}
