/**
 * Cấp N3: nội dung chép từ giáo trình "Gungun Joutatsu N3" (Dũng Mori). Sách chia 9 chương, mỗi chương 3 bài,
 * mỗi bài gồm chữ Hán, từ vựng và ngữ pháp thường gặp trong đề thi. Mỗi phần một file văn bản trong thư mục này.
 */
import { n4 } from '../n4';
import { n5 } from '../n5';
import { makeHanviet, parseGrammar, parseKanjiLessons, parseVocab } from '../parse';
import type { GrammarPartInfo, Level } from '../types';
import kanjiText from './kanji.txt?raw';
import grammarText from './ngu-phap.txt?raw';
import vocabText from './tu-vung.txt?raw';

const LEVEL = 'n3';

/** Mỗi chương của sách là một phần ngữ pháp. */
const grammarParts: GrammarPartInfo[] = [
  {
    id: 'c1',
    title: 'Chương 1',
    description: '～ば～ほど, ～ようなら, ～ように, ～ところだ, ～って, ～らしい, ～について, ～にとって, ～に対して, ～に従って...',
  },
];

const { kanji, sets: kanjiSets } = parseKanjiLessons(kanjiText, { level: LEVEL });

/** Âm Hán Việt tự ghép cho từ sách không ghi âm, từ chữ Hán N5, N4 và N3. */
const hanvietOf = makeHanviet(
  new Map([...n5.kanji, ...n4.kanji, ...kanji].filter((k) => k.hanviet).map((k) => [k.char, k.hanviet])),
);

const vocabSets = parseVocab(vocabText, { level: LEVEL, hanviet: hanvietOf });
for (const s of vocabSets) s.description = `Từ vựng ${s.title} (${s.words.length} từ), mỗi từ kèm câu ví dụ.`;

export const n3: Level = {
  id: LEVEL,
  label: 'N3',
  name: 'Trung cấp',
  book: 'Dũng Mori: Gungun Joutatsu N3',
  vocabSets,
  words: vocabSets.flatMap((s) => s.words),
  radicals: [],
  kanji,
  kanjiSets,
  grammarParts,
  grammarSections: parseGrammar(grammarText),
  analyses: [],
};
