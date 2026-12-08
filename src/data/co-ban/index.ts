/** Chặng Cơ bản (nhập môn): bảng chữ cái kana, câu chào hỏi, chữ cái Latinh. Nội dung từ sách "Tổng ôn sơ cấp N5". */
import { allKana } from '../kana';
import { hanvietOf } from '../n5';
import { parseVocab } from '../parse';
import type { Level } from '../types';
import basicText from './co-ban.txt?raw';

const descriptions: Record<string, string> = {
  'chao-hoi': 'Những câu chào hỏi, cảm ơn, xin lỗi dùng hằng ngày và hoàn cảnh sử dụng.',
  'chu-cai-latinh': 'Cách người Nhật đọc tên các chữ cái A–Z, dùng khi đọc từ viết tắt.',
};

const vocabSets = parseVocab(basicText, { level: 'co-ban', descriptions, hanviet: hanvietOf });
const count = (slug: string) => vocabSets.find((s) => s.slug === slug)?.words.length ?? 0;

export const coBan: Level = {
  id: 'co-ban',
  label: 'Cơ bản',
  name: 'Nhập môn',
  book: 'Tổng ôn sơ cấp N5',
  stats: [
    { value: allKana('hiragana').length, label: 'chữ Hiragana' },
    { value: allKana('katakana').length, label: 'chữ Katakana' },
    { value: count('chao-hoi'), label: 'câu chào hỏi' },
    { value: count('chu-cai-latinh'), label: 'chữ cái Latinh' },
  ],
  vocabSets,
  words: vocabSets.flatMap((s) => s.words),
  radicals: [],
  kanji: [],
  kanjiSets: [],
  grammarParts: [],
  grammarSections: [],
  analyses: [],
};
