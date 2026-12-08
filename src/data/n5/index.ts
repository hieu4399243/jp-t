/** Cấp N5: nội dung chép từ sách "Tổng ôn sơ cấp N5", mỗi phần một file văn bản trong thư mục này. */
import { makeKanjiSets } from '../level';
import { makeHanviet, parseAnalysis, parseCounters, parseGrammar, parseKanji, parseRadicals, parseVocab } from '../parse';
import type { GrammarPartInfo, Level } from '../types';
import analysisText from './phan-tich.txt?raw';
import radicalText from './bo-thu.txt?raw';
import basicText from './co-ban.txt?raw';
import kanjiText from './kanji.txt?raw';
import grammarText from './ngu-phap.txt?raw';
import counterText from './so-dem.txt?raw';
import vocabText from './tu-vung.txt?raw';

const LEVEL = 'n5';

const descriptions: Record<string, string> = {
  'chao-hoi': 'Những câu chào hỏi, cảm ơn, xin lỗi dùng hằng ngày và hoàn cảnh sử dụng.',
  'chu-cai-latinh': 'Cách người Nhật đọc tên các chữ cái A–Z, dùng khi đọc từ viết tắt.',
  'tu-de-hoi': 'Ai, cái gì, ở đâu, khi nào, tại sao… kèm câu ví dụ.',
  'ko-so-a-do': 'Hệ thống từ chỉ thị これ・それ・あれ・どれ và các biến thể.',
  'co-the': 'Tên các bộ phận trên cơ thể người.',
  'mau-sac': 'Tên các màu sắc thường gặp.',
  'quoc-gia': 'Tên một số quốc gia và cách gọi người, ngôn ngữ.',
  'nghe-nghiep': 'Tên các nghề nghiệp thường gặp.',
  'danh-tu': 'Danh từ N5 xếp theo thứ tự あいうえお.',
  'tinh-tu-i': 'Tính từ kết thúc bằng い.',
  'tinh-tu-na': 'Tính từ đi kèm な khi bổ nghĩa cho danh từ.',
  katakana: 'Từ vay mượn viết bằng katakana, kèm từ gốc.',
  'dong-tu-1': 'Động từ nhóm 1, kèm thể ます.',
  'dong-tu-2': 'Động từ nhóm 2, kèm thể ます.',
  'dong-tu-3': 'Động từ nhóm 3 (する・来る và danh từ + する), kèm thể ます.',
  'pho-tu': 'Phó từ và liên từ thường gặp.',
};

const grammarParts: GrammarPartInfo[] = [
  { id: 'dong-tu', title: 'Phần 1: Ngữ pháp liên quan đến động từ', description: 'Nhóm động từ và 8 thể động từ cùng các mẫu câu đi kèm.' },
  {
    id: 'tinh-tu-danh-tu',
    title: 'Phần 2: Ngữ pháp liên quan đến tính từ – danh từ',
    description: 'Cách chia tính từ, danh từ và một số mẫu câu khác.',
  },
  { id: 'tro-tu', title: 'Phần 3: Trợ từ', description: 'Các cách dùng của trợ từ は、が、を、で、に、へ、も、と、の、から、まで.' },
];

const kanji = parseKanji(kanjiText, { level: LEVEL });

/** Âm Hán Việt của một từ, ghép từ danh sách chữ Hán N5. */
export const hanvietOf = makeHanviet(new Map(kanji.filter((k) => k.hanviet).map((k) => [k.char, k.hanviet])));

const vocabSets = [
  ...parseVocab(basicText, { level: LEVEL, descriptions, hanviet: hanvietOf }),
  ...parseVocab(vocabText, { level: LEVEL, descriptions, hanviet: hanvietOf }),
  ...parseCounters(counterText, { level: LEVEL }),
];

export const n5: Level = {
  id: LEVEL,
  label: 'N5',
  name: 'Sơ cấp',
  book: 'Tổng ôn sơ cấp N5',
  heading: 'Ôn trọn kiến thức N5: chữ Hán, từ vựng, ngữ pháp',
  intro:
    'Nội dung xếp theo sách “Tổng ôn sơ cấp N5”: kiến thức cơ bản, chữ Hán, từ vựng, ngữ pháp và phân tích các mẫu dễ nhầm. Có flashcard, trắc nghiệm và phát âm. Tiến độ tự lưu trên máy bạn.',
  vocabSets,
  words: vocabSets.flatMap((s) => s.words),
  radicals: parseRadicals(radicalText),
  kanji,
  kanjiSets: makeKanjiSets(kanji),
  grammarParts,
  grammarSections: parseGrammar(grammarText),
  analyses: parseAnalysis(analysisText),
};
