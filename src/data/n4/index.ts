/**
 * Cấp N4: nội dung chép từ ba tài liệu khóa sơ cấp N4 của Dũng Mori: Từ vựng N4 và Kanji N4 (bài 15–33),
 * Tổng hợp ngữ pháp N4 (137 mẫu, chia thành các bài theo chủ đề). Mỗi phần một file văn bản trong thư mục này.
 * Từ vựng theo bài còn được gom lại theo loại từ (ký hiệu của sách) và theo chủ đề (chu-de.txt, JP-T tự chia).
 * Hội thoại (hoi-thoai.txt): câu hỏi giao tiếp theo bài Minna no Nihongo 26–50, chép từ tài liệu của Phương Dung (Học Từ Gốc).
 */
import { n5 } from '../n5';
import { kanjiMeanings } from '../kanji-meanings';
import { groupByPos, makeHanviet, parseGrammar, parseKaiwa, parseListening, parseKanjiLessons, parseVocab, parseVocabGroups, type PosGroup } from '../parse';
import type { GrammarPartInfo, Level } from '../types';
import topicText from './chu-de.txt?raw';
import kaiwaText from './hoi-thoai.txt?raw';
import kanjiText from './kanji.txt?raw';
import grammarText from './ngu-phap.txt?raw';
import listeningText from './nghe.txt?raw';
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

const listening = parseListening(listeningText);
const { kanji, sets: kanjiSets } = parseKanjiLessons(kanjiText, { level: LEVEL, meanings: kanjiMeanings });

/** Âm Hán Việt của một từ, ghép từ chữ Hán N5 và N4. */
export const hanvietOf = makeHanviet(new Map([...n5.kanji, ...kanji].filter((k) => k.hanviet).map((k) => [k.char, k.hanviet])));

const lessonSets = parseVocab(vocabText, { level: LEVEL, hanviet: hanvietOf });
for (const s of lessonSets) s.description = `Từ vựng ${s.title.toLowerCase()} (${s.words.length} từ).`;
const words = lessonSets.flatMap((s) => s.words);

/** Nhóm loại từ theo ký hiệu của sách; từ ghép hai loại (N/V III, N/Aな...) vào nhóm hay dùng hơn. */
const posGroups: PosGroup[] = [
  { slug: 'danh-tu', title: 'Danh từ', titleJp: '名詞', icon: '📦', pos: ['N', 'N/Adv'] },
  { slug: 'dong-tu-1', title: 'Động từ nhóm 1', titleJp: '動詞Ⅰグループ', icon: '🏃', pos: ['V I'] },
  { slug: 'dong-tu-2', title: 'Động từ nhóm 2', titleJp: '動詞Ⅱグループ', icon: '🚶', pos: ['V II'] },
  { slug: 'dong-tu-3', title: 'Động từ nhóm 3, danh từ + する', titleJp: '動詞Ⅲグループ', icon: '🛠️', pos: ['V III', 'N/V III'] },
  { slug: 'tinh-tu-i', title: 'Tính từ đuôi い', titleJp: 'い形容詞', icon: '🌡️', pos: ['Aい'] },
  { slug: 'tinh-tu-na', title: 'Tính từ đuôi な', titleJp: 'な形容詞', icon: '💎', pos: ['Aな', 'N/Aな', 'Adv/Aな'] },
  { slug: 'pho-tu', title: 'Phó từ, liên từ', titleJp: '副詞・接続詞', icon: '🔗', pos: ['Adv', ''] },
  { slug: 'cum-tu', title: 'Cụm từ, câu giao tiếp', titleJp: '表現', icon: '💬', pos: ['Exp'] },
];
const groups = [...parseVocabGroups(topicText, words, 'chu-de'), ...groupByPos(words, posGroups)];
for (const s of groups) s.description = `${s.title} (${s.words.length} từ), gom từ các bài 15–33.`;
const vocabSets = [...lessonSets, ...groups];

export const n4: Level = {
  id: LEVEL,
  label: 'N4',
  name: 'Sơ cấp',
  book: 'Dũng Mori: Từ vựng N4, Kanji N4, Tổng hợp ngữ pháp N4',
  vocabSets,
  words,
  radicals: [],
  kanji,
  kanjiSets,
  grammarParts,
  grammarSections: parseGrammar(grammarText),
  analyses: [],
  kaiwa: parseKaiwa(kaiwaText).map((k) => ({ ...k, listening: listening.filter((l) => l.page === k.id) })),
};
