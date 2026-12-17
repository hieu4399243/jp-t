/**
 * Gộp dữ liệu trên máy với dữ liệu trong tài khoản: dùng khi đăng nhập lần đầu trên một máy
 * (tiến độ học lúc chưa đăng nhập được giữ lại), hoặc khi máy có thay đổi chưa kịp lưu lên.
 */
import type { NoteEntry } from './notebook';
import type { Plans } from './plan';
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

/**
 * Lộ trình lập sau thắng (lập lại là bỏ lộ trình cũ). Cùng một lộ trình thì gộp các ngày đã xong
 * và điểm bài kiểm tra (lấy cao nhất), ngày bắt đầu lấy theo bản sửa sau (dời lịch).
 */
export function mergePlans(a: Plans, b: Plans): Plans {
  const out: Plans = { ...a };
  for (const [id, p] of Object.entries(b)) {
    const q = out[id];
    if (!q || p.createdAt > q.createdAt) out[id] = p;
    else if (p.createdAt === q.createdAt) {
      const newer = p.updatedAt > q.updatedAt ? p : q;
      const tests = { ...q.tests };
      for (const [d, v] of Object.entries(p.tests)) tests[Number(d)] = Math.max(tests[Number(d)] ?? -1, v);
      out[id] = { ...newer, done: [...new Set([...q.done, ...p.done])].sort((x, y) => x - y), tests };
    }
  }
  return out;
}

export function sameData(a: unknown, b: unknown): boolean {
  return JSON.stringify(a) === JSON.stringify(b);
}
