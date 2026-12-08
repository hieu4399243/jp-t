import kanjiText from './n5/kanji.txt?raw';
import radicalText from './n5/bo-thu.txt?raw';
import { makeHanviet, parseKanji, parseRadicals } from './parse';
import type { KanjiSet } from './types';

export const radicals = parseRadicals(radicalText);
export const kanjiList = parseKanji(kanjiText);

/** Số chữ mỗi bộ khi học: chia theo số thứ tự trong sách (001–020, 021–040, ...). */
const SET_SIZE = 20;

function pad(n: number) {
  return String(n).padStart(3, '0');
}

export const kanjiSets: KanjiSet[] = (() => {
  const last = Math.max(...kanjiList.map((k) => k.no));
  const sets: KanjiSet[] = [];
  for (let from = 1; from <= last; from += SET_SIZE) {
    // Bộ cuối gom luôn phần lẻ để không có bộ quá ít chữ.
    const to = last - from < SET_SIZE * 1.5 ? last : from + SET_SIZE - 1;
    sets.push({
      slug: `${pad(from)}-${pad(to)}`,
      title: `Chữ Hán ${pad(from)}–${pad(to)}`,
      kanji: kanjiList.filter((k) => k.no >= from && k.no <= to),
    });
    if (to === last) break;
  }
  return sets;
})();

export function findKanjiSet(slug: string): KanjiSet | undefined {
  return kanjiSets.find((s) => s.slug === slug);
}

/** Âm Hán Việt của một từ, ghép từ danh sách chữ Hán N5. */
export const hanvietOf = makeHanviet(new Map(kanjiList.filter((k) => k.hanviet).map((k) => [k.char, k.hanviet])));
