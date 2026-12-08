import basicText from './n5/co-ban.txt?raw';
import counterText from './n5/so-dem.txt?raw';
import vocabText from './n5/tu-vung.txt?raw';
import { hanvietOf } from './kanji';
import { parseCounters, parseVocab } from './parse';
import type { VocabPart, VocabSet, Word } from './types';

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

export const vocabSets: VocabSet[] = [
  ...parseVocab(basicText, { descriptions, hanviet: hanvietOf }),
  ...parseVocab(vocabText, { descriptions, hanviet: hanvietOf }),
  ...parseCounters(counterText),
];

export const allSets = vocabSets;

export const allWords: Word[] = vocabSets.flatMap((s) => s.words);

export function setsOf(part: VocabPart): VocabSet[] {
  return vocabSets.filter((s) => s.part === part);
}

export function findSet(slug: string): VocabSet | undefined {
  return vocabSets.find((s) => s.slug === slug);
}

export function setOfWord(id: string): VocabSet | undefined {
  return vocabSets.find((s) => s.words.some((w) => w.id === id));
}
