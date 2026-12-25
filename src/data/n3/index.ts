/**
 * Cấp N3: nội dung chép từ giáo trình "Gungun Joutatsu N3" (Dũng Mori). Sách chia 9 chương, chương 1–8 có 3 bài,
 * chương 9 có 2 bài; mỗi bài gồm chữ Hán, từ vựng và ngữ pháp thường gặp trong đề thi. Mỗi phần một file văn bản trong thư mục này.
 * Từ vựng theo bài còn được gom lại theo chủ đề (chu-de.txt, JP-T tự chia) và theo loại từ (ký hiệu của sách), xem ../gungun.ts.
 * Từ trọng tâm JLPT (trong-tam.txt) và bảng ôn 110 ngữ pháp (on-ngu-phap.txt) chép từ tài liệu của Phương Dung (Học từ Gốc);
 * từ nào đã có ở N3, N4, N5 thì dùng chung mã nên chung tiến độ.
 * Đọc hiểu (doc-hieu.txt) chép từ tài liệu đọc hiểu đi kèm, 9 chương theo kỹ năng; đáp án do JP-T soạn.
 */
import { n4 } from '../n4';
import { n5 } from '../n5';
import { gungunGroups } from '../gungun';
import { kanjiMeanings } from '../kanji-meanings';
import { makeHanviet, parseGrammar, parseKanjiLessons, parseKeyVocab, parseReading, parseVocab } from '../parse';
import type { GrammarPartInfo, Level } from '../types';
import topicText from './chu-de.txt?raw';
import readingText from './doc-hieu.txt?raw';
import kanjiText from './kanji.txt?raw';
import grammarText from './ngu-phap.txt?raw';
import reviewText from './on-ngu-phap.txt?raw';
import keyText from './trong-tam.txt?raw';
import vocabText from './tu-vung.txt?raw';

const LEVEL = 'n3';

const grammarSections = parseGrammar(grammarText);

/** Mỗi chương của sách là một phần ngữ pháp; mô tả liệt kê các mẫu lấy từ tên các bài trong chương. */
const grammarParts: GrammarPartInfo[] = Array.from({ length: 9 }, (_, i) => {
  const id = `c${i + 1}`;
  const names = grammarSections
    .filter((s) => s.part === id)
    .flatMap((s) => s.title.replace(/^Bài \d+: /, '').split(', '));
  return { id, title: `Chương ${i + 1}`, description: names.slice(0, 10).join(', ') + (names.length > 10 ? '...' : '') };
});

const { kanji, sets: kanjiSets } = parseKanjiLessons(kanjiText, { level: LEVEL, meanings: kanjiMeanings });

/** Âm Hán Việt tự ghép cho từ sách không ghi âm, từ chữ Hán N5, N4 và N3. */
const hanvietOf = makeHanviet(
  new Map([...n5.kanji, ...n4.kanji, ...kanji].filter((k) => k.hanviet).map((k) => [k.char, k.hanviet])),
);

const lessonSets = parseVocab(vocabText, { level: LEVEL, hanviet: hanvietOf });
for (const s of lessonSets) s.description = `Từ vựng ${s.title} (${s.words.length} từ), mỗi từ kèm câu ví dụ.`;
const lessonWords = lessonSets.flatMap((s) => s.words);

const keySets = parseKeyVocab(keyText, [...lessonWords, ...n4.words, ...n5.words], { level: LEVEL, hanviet: hanvietOf });
for (const s of keySets) s.description = `${s.title} (${s.words.length} từ), theo tài liệu của Phương Dung (Học từ Gốc).`;

export const n3: Level = {
  id: LEVEL,
  label: 'N3',
  name: 'Trung cấp',
  book: 'Dũng Mori: Gungun Joutatsu N3',
  vocabSets: [...lessonSets, ...keySets, ...gungunGroups(topicText, lessonWords)],
  words: [...lessonWords, ...keySets.flatMap((s) => s.extra ?? [])],
  radicals: [],
  kanji,
  kanjiSets,
  grammarParts,
  grammarSections,
  grammarReview: {
    title: 'Ôn nhanh 110 mẫu ngữ pháp N3',
    description:
      'Các mẫu theo giáo trình 耳から覚える N3, chỉ có mẫu và nghĩa ngắn để ôn trước khi thi. Nguồn: tài liệu của Phương Dung (Học từ Gốc).',
    sections: parseGrammar(reviewText),
  },
  analyses: [],
  reading: parseReading(readingText),
};
