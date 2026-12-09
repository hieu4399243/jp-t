/**
 * Gộp dữ liệu trên máy với dữ liệu trong tài khoản: dùng khi đăng nhập lần đầu trên một máy
 * (tiến độ học lúc chưa đăng nhập được giữ lại), hoặc khi máy có thay đổi chưa kịp lưu lên.
 */
import type { NoteEntry } from './notebook';
import type { Progress } from './progress';

/** Thuộc ở một bên là thuộc; chưa thuộc chỉ giữ nếu không bên nào đã thuộc; điểm lấy cao nhất. */
export function mergeProgress(a: Progress, b: Progress): Progress {
  const known = { ...a.known, ...b.known };
  const unknown: Progress['unknown'] = {};
  for (const id of Object.keys({ ...a.unknown, ...b.unknown })) if (!known[id]) unknown[id] = true;
  const best = { ...a.best };
  for (const [key, value] of Object.entries(b.best)) best[key] = Math.max(best[key] ?? -1, value);
  return { known, unknown, best };
}

function noteKey(e: NoteEntry): string {
  return e.source ?? `${e.word}|${e.kana}`;
}

/** Hợp hai sổ tay, bỏ từ trùng (cùng từ gốc, hoặc cùng cách viết và cách đọc); mới nhất lên đầu. */
export function mergeNotes(a: NoteEntry[], b: NoteEntry[]): NoteEntry[] {
  const seen = new Set<string>();
  const out: NoteEntry[] = [];
  for (const e of [...a, ...b]) {
    const key = noteKey(e);
    if (seen.has(key)) continue;
    seen.add(key);
    out.push(e);
  }
  return out.sort((x, y) => y.addedAt - x.addedAt);
}

export function sameData(a: unknown, b: unknown): boolean {
  return JSON.stringify(a) === JSON.stringify(b);
}
