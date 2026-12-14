/** Ký hiệu loại từ trong sách (N, V I, Aな...) và tên tiếng Việt. Ký hiệu ghép bằng "/" như "N/V III". */
const names: Record<string, string> = {
  N: 'Danh từ',
  'V I': 'Động từ nhóm 1',
  'V II': 'Động từ nhóm 2',
  'V III': 'Động từ nhóm 3',
  Aい: 'Tính từ い',
  Aな: 'Tính từ な',
  Adv: 'Phó từ',
  Exp: 'Cụm từ',
};

export function posLabel(pos: string): string {
  return pos
    .split('/')
    .map((p) => names[p.trim()] ?? p.trim())
    .join(' / ');
}
