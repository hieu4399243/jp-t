/** Tra âm Hán Việt và nghĩa của một chữ hoặc thành phần chữ (亻, 動...) qua chữ Hán mọi cấp và bảng bộ thủ N5. */
import { levels } from './levels';

export interface CharInfo {
  hanviet: string;
  meaning?: string;
  /** Là bộ thủ trong bảng bộ thủ */
  radical?: boolean;
}

let table: Map<string, CharInfo> | null = null;

function build(): Map<string, CharInfo> {
  const out = new Map<string, CharInfo>();
  // Bộ thủ trước, chữ Hán sau: chữ vừa là bộ vừa là chữ Hán (木, 日) lấy nghĩa của chữ Hán, vẫn ghi là bộ thủ.
  for (const level of levels)
    for (const r of level.radicals)
      for (const ch of [...r.chars].filter((c) => c.trim())) out.set(ch, { hanviet: r.hanviet, meaning: r.meaning, radical: true });
  for (const level of levels)
    for (const k of level.kanji) {
      if (!k.hanviet) continue;
      const prev = out.get(k.char);
      if (prev && !prev.radical) continue;
      out.set(k.char, { hanviet: k.hanviet, meaning: k.meaning ?? prev?.meaning, radical: prev?.radical });
    }
  return out;
}

/** Thông tin của chữ `char`, thử cả chữ gốc (亻 → 人) nếu có. */
export function charInfo(char: string, original?: string): CharInfo | undefined {
  table ??= build();
  return table.get(char) ?? (original ? table.get(original) : undefined);
}

/** "Thể", "Chuyển": âm Hán Việt viết hoa chữ cái đầu mỗi tiếng. */
export function titleHanviet(hv: string): string {
  return hv.toLocaleLowerCase('vi').replace(/(^|[\s,])(\p{L})/gu, (_, sep: string, c: string) => sep + c.toLocaleUpperCase('vi'));
}
