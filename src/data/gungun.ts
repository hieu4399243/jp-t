/** Phần dùng chung cho hai cấp theo giáo trình Gungun Joutatsu (N3, N2): cùng ký hiệu loại từ, cùng cách gom từ. */
import { groupByPos, parseVocabGroups, type PosGroup } from './parse';
import type { VocabSet, Word } from './types';

/** Nhóm loại từ theo ký hiệu của sách; từ ghép nhiều loại vào nhóm hay dùng hơn. Sách không chia động từ theo nhóm 1/2/3. */
const posGroups: PosGroup[] = [
  { slug: 'danh-tu', title: 'Danh từ', titleJp: '名詞', icon: '📦', pos: ['N', 'N/PT'] },
  {
    slug: 'danh-tu-suru',
    title: 'Danh từ + する',
    titleJp: 'する動詞',
    icon: '🛠️',
    pos: ['N/Nする', 'Nする', 'N/Nする/Aな', 'N/Aな/Nする'],
  },
  { slug: 'dong-tu', title: 'Động từ', titleJp: '動詞', icon: '🏃', pos: ['V'] },
  { slug: 'tinh-tu-i', title: 'Tính từ đuôi い', titleJp: 'い形容詞', icon: '🌡️', pos: ['Aい'] },
  { slug: 'tinh-tu-na', title: 'Tính từ đuôi な', titleJp: 'な形容詞', icon: '💎', pos: ['Aな', 'N/Aな', 'Aな/N', 'Aな/PT'] },
  {
    slug: 'pho-tu',
    title: 'Phó từ, liên từ',
    titleJp: '副詞・接続詞',
    icon: '🔗',
    pos: ['PT', 'PT/N', 'PT/Aな', 'PT/Nする', 'LT', 'Định ngữ'],
  },
  { slug: 'tien-to', title: 'Tiền tố', titleJp: '接頭語', icon: '⬅️', pos: ['Tiền tố'] },
  { slug: 'hau-to', title: 'Hậu tố, đơn vị đếm', titleJp: '接尾語', icon: '➡️', pos: ['Hậu tố', 'Đơn vị đo'] },
];

/** Các bộ gom lại từ mọi bài: theo chủ đề (chu-de.txt của cấp) rồi theo loại từ. */
export function gungunGroups(topicText: string, words: Word[]): VocabSet[] {
  const groups = [...parseVocabGroups(topicText, words, 'chu-de'), ...groupByPos(words, posGroups)];
  for (const s of groups) s.description = `${s.title} (${s.words.length} từ), gom từ các bài của 9 chương.`;
  return groups;
}
