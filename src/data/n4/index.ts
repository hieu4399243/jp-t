/**
 * Cấp N4: nội dung chép từ ba tài liệu khóa sơ cấp N4 của Dũng Mori: Từ vựng N4 và Kanji N4 (bài 15–33),
 * Tổng hợp ngữ pháp N4 (137 mẫu, chia thành các bài theo chủ đề). Mỗi phần một file văn bản trong thư mục này.
 */
import { n5 } from '../n5';
import { kanjiMeanings } from '../kanji-meanings';
import { makeHanviet, parseGrammar, parseKanjiLessons, parseVocab } from '../parse';
import type { GrammarPartInfo, Level } from '../types';
import kanjiText from './kanji.txt?raw';
import grammarText from './ngu-phap.txt?raw';
import vocabText from './tu-vung.txt?raw';

const LEVEL = 'n4';

const grammarParts: GrammarPartInfo[] = [
  {
    id: 'p1',
    title: 'Phần 1: Phỏng đoán, truyền đạt, danh từ hóa (001–043)',
    description: 'でしょう・かもしれない・みたい・らしい・そうだ, 〜んです, tự – tha động từ, mệnh đề bổ nghĩa và cách danh từ hóa bằng の.',
  },
  {
    id: 'p2',
    title: 'Phần 2: Mệnh lệnh, cho nhận, bị động, thể て (044–094)',
    description: 'Thể mệnh lệnh – cấm đoán, もらう・いただく, thể bị động, ことにする・ようにする, つもり, ところ, てしまう・ておく.',
  },
  {
    id: 'p3',
    title: 'Phần 3: Sai khiến, kính ngữ, câu phức (095–137)',
    description: 'Thể sai khiến, khiêm nhường – tôn kính ngữ, とき・間・まで, ので・のに・ても・たら・と, ために・ように.',
  },
];

const { kanji, sets: kanjiSets } = parseKanjiLessons(kanjiText, { level: LEVEL, meanings: kanjiMeanings });

/** Âm Hán Việt của một từ, ghép từ chữ Hán N5 và N4. */
export const hanvietOf = makeHanviet(new Map([...n5.kanji, ...kanji].filter((k) => k.hanviet).map((k) => [k.char, k.hanviet])));

const vocabSets = parseVocab(vocabText, { level: LEVEL, hanviet: hanvietOf });
for (const s of vocabSets) s.description = `Từ vựng ${s.title.toLowerCase()} (${s.words.length} từ).`;

export const n4: Level = {
  id: LEVEL,
  label: 'N4',
  name: 'Sơ cấp',
  book: 'Dũng Mori: Từ vựng N4, Kanji N4, Tổng hợp ngữ pháp N4',
  vocabSets,
  words: vocabSets.flatMap((s) => s.words),
  radicals: [],
  kanji,
  kanjiSets,
  grammarParts,
  grammarSections: parseGrammar(grammarText),
  analyses: [],
};
