/**
 * Cấp N2: nội dung chép từ giáo trình "Gungun Joutatsu N2" (Dũng Mori), bản tổng hợp ba file chữ Hán, từ vựng, ngữ pháp.
 * Sách chia 9 chương, chương 1–7 có 3 bài, chương 8–9 có 2 bài; mỗi bài gồm chữ Hán, từ vựng và ngữ pháp.
 * Từ vựng theo bài còn được gom lại theo chủ đề (chu-de.txt, JP-T tự chia) và theo loại từ (ký hiệu của sách), xem ../gungun.ts.
 * Đọc hiểu (doc-hieu.txt) chép từ tài liệu đọc hiểu đi kèm, 9 chương theo kỹ năng; đáp án do JP-T soạn.
 */
import { gungunGroups } from '../gungun';
import { kanjiMeanings } from '../kanji-meanings';
import { n3 } from '../n3';
import { n4 } from '../n4';
import { n5 } from '../n5';
import { makeHanviet, parseGrammar, parseKanjiLessons, parseReading, parseVocab } from '../parse';
import type { GrammarPartInfo, Level } from '../types';
import topicText from './chu-de.txt?raw';
import readingText from './doc-hieu.txt?raw';
import kanjiText from './kanji.txt?raw';
import grammarText from './ngu-phap.txt?raw';
import vocabText from './tu-vung.txt?raw';

const LEVEL = 'n2';

const grammarSections = parseGrammar(grammarText);

/** Tên nhóm ngữ pháp của sách theo chương. */
function partKind(chapter: number): string {
  if (chapter <= 3) return 'Ngữ pháp thường gặp trong đề thi';
  if (chapter <= 7) return 'Ngữ pháp trọng tâm';
  return 'Ngữ pháp nâng cao';
}

/** Mỗi chương của sách là một phần ngữ pháp; mô tả liệt kê các mẫu lấy từ tên các bài trong chương. */
const grammarParts: GrammarPartInfo[] = Array.from({ length: 9 }, (_, i) => {
  const id = `c${i + 1}`;
  const names = grammarSections
    .filter((s) => s.part === id)
    .flatMap((s) => s.title.replace(/^Bài \d+: /, '').split(', '));
  return {
    id,
    title: `Chương ${i + 1} · ${partKind(i + 1)}`,
    description: names.slice(0, 10).join(', ') + (names.length > 10 ? '...' : ''),
  };
});

const { kanji, sets: kanjiSets } = parseKanjiLessons(kanjiText, { level: LEVEL, meanings: kanjiMeanings });

/** Âm Hán Việt tự ghép cho từ sách không ghi âm, từ chữ Hán N5 đến N2. */
const hanvietOf = makeHanviet(
  new Map([...n5.kanji, ...n4.kanji, ...n3.kanji, ...kanji].filter((k) => k.hanviet).map((k) => [k.char, k.hanviet])),
);

const lessonSets = parseVocab(vocabText, { level: LEVEL, hanviet: hanvietOf });
for (const s of lessonSets) s.description = `Từ vựng ${s.title} (${s.words.length} từ), mỗi từ kèm câu ví dụ.`;
const words = lessonSets.flatMap((s) => s.words);

export const n2: Level = {
  id: LEVEL,
  label: 'N2',
  name: 'Trung cao cấp',
  book: 'Dũng Mori: Gungun Joutatsu N2',
  vocabSets: [...lessonSets, ...gungunGroups(topicText, words)],
  words,
  radicals: [],
  kanji,
  kanjiSets,
  grammarParts,
  grammarSections,
  analyses: [],
  reading: parseReading(readingText),
};
