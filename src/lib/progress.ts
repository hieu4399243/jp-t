import { useSyncExternalStore } from 'react';
import { movedId } from './migrate';

/**
 * Tiến độ học lưu trong localStorage của trình duyệt (không cần tài khoản).
 * - known: các từ, chữ Hán đã đánh dấu "đã nhớ", theo mã có tiền tố cấp độ ("n5:danh-tu-12")
 * - best: điểm cao nhất (%) theo khóa, ví dụ "n5:tv:chao-hoi", "n5:np:the-te";
 *   riêng bảng chữ cái không thuộc cấp nào: "kana:hiragana"
 */
export interface Progress {
  known: Record<string, true>;
  best: Record<string, number>;
}

/** Loại điểm: tv bộ từ vựng, kj bộ chữ Hán, bt bộ thủ, np bài ngữ pháp. */
export type ScoreKind = 'tv' | 'kj' | 'bt' | 'np';

export function scoreKey(level: string, kind: ScoreKind, id: string): string {
  return `${level}:${kind}:${id}`;
}

const STORAGE_KEY = 'jpt-progress-v2';
/** Bản v1 có từ khi trang chỉ có N5, mã chưa có tiền tố cấp độ. */
const V1_KEY = 'jpt-progress-v1';
const empty: Progress = { known: {}, best: {} };

/** Chuyển tiến độ v1 sang v2: mọi mã thêm tiền tố "n5:", trừ điểm bảng chữ cái. */
export function migrateV1(data: Partial<Progress>): Progress {
  const known: Progress['known'] = {};
  for (const id of Object.keys(data.known ?? {})) known[`n5:${id}`] = true;
  const best: Progress['best'] = {};
  for (const [key, value] of Object.entries(data.best ?? {})) best[key.startsWith('kana:') ? key : `n5:${key}`] = value;
  return { known, best };
}

function read(key: string): Partial<Progress> | null {
  const raw = localStorage.getItem(key);
  return raw ? (JSON.parse(raw) as Partial<Progress>) : null;
}

/** Các bộ đã chuyển sang chặng Cơ bản: đổi mã tiến độ theo (chạy lại nhiều lần vẫn vậy). */
export function migrateMoved(data: Progress): Progress {
  const keys = [...Object.keys(data.known), ...Object.keys(data.best)];
  if (!keys.some((k) => movedId(k) !== k)) return data;
  const known: Progress['known'] = {};
  for (const id of Object.keys(data.known)) known[movedId(id)] = true;
  const best: Progress['best'] = {};
  for (const [key, value] of Object.entries(data.best)) best[movedId(key)] = value;
  return { known, best };
}

function load(): Progress {
  try {
    const data = read(STORAGE_KEY);
    // Bản v1 thì chuyển sang v2, giữ nguyên bản v1 trong máy.
    const old = data ? null : read(V1_KEY);
    const current: Progress = data ? { known: data.known ?? {}, best: data.best ?? {} } : old ? migrateV1(old) : empty;
    const next = migrateMoved(current);
    if (next !== current || old) localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
    return next;
  } catch {
    return empty;
  }
}

let state: Progress = typeof localStorage === 'undefined' ? empty : load();
const listeners = new Set<() => void>();

function commit(next: Progress) {
  state = next;
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  } catch {
    // Bộ nhớ đầy hoặc chế độ riêng tư: vẫn giữ tiến độ trong phiên hiện tại.
  }
  listeners.forEach((l) => l());
}

function subscribe(cb: () => void) {
  listeners.add(cb);
  // Đồng bộ khi học song song ở nhiều tab.
  const onStorage = (e: StorageEvent) => {
    if (e.key === STORAGE_KEY) {
      state = load();
      cb();
    }
  };
  window.addEventListener('storage', onStorage);
  return () => {
    listeners.delete(cb);
    window.removeEventListener('storage', onStorage);
  };
}

export function useProgress(): Progress {
  return useSyncExternalStore(subscribe, () => state);
}

export function setKnown(wordId: string, known: boolean) {
  if (Boolean(state.known[wordId]) === known) return;
  const next = { ...state.known };
  if (known) next[wordId] = true;
  else delete next[wordId];
  commit({ ...state, known: next });
}

/** Lưu điểm nếu cao hơn điểm cũ. */
export function recordScore(key: string, percent: number) {
  const p = Math.round(percent);
  if ((state.best[key] ?? -1) >= p) return;
  commit({ ...state, best: { ...state.best, [key]: p } });
}

/** Xoá tiến độ của một cấp độ (các mã bắt đầu bằng "<cấp>:"). */
export function resetLevelProgress(level: string) {
  const prefix = `${level}:`;
  const keep = <T>(obj: Record<string, T>) => Object.fromEntries(Object.entries(obj).filter(([k]) => !k.startsWith(prefix)));
  commit({ known: keep(state.known) as Progress['known'], best: keep(state.best) });
}

/** Có tiến độ nào của cấp độ này không. */
export function hasLevelProgress(progress: Progress, level: string): boolean {
  const prefix = `${level}:`;
  return [...Object.keys(progress.known), ...Object.keys(progress.best)].some((k) => k.startsWith(prefix));
}

export function countKnown(progress: Progress, wordIds: string[]): number {
  return wordIds.reduce((n, id) => n + (progress.known[id] ? 1 : 0), 0);
}
