import { useSyncExternalStore } from 'react';
import { movedId } from './migrate';

export interface Progress {
  known: Record<string, true>;
  unknown: Record<string, true>;
  best: Record<string, number>;
}

export type Mark = 'known' | 'unknown' | null;

export type ScoreKind = 'tv' | 'kj' | 'bt' | 'np' | 'dh';

export function scoreKey(level: string, kind: ScoreKind, id: string): string {
  return `${level}:${kind}:${id}`;
}

const STORAGE_KEY = 'jpt-progress-v2';
const V1_KEY = 'jpt-progress-v1';
const empty: Progress = { known: {}, unknown: {}, best: {} };

/** Chuyển tiến độ v1 sang v2: mọi mã thêm tiền tố "n5:", trừ điểm bảng chữ cái. */
export function migrateV1(data: Partial<Progress>): Progress {
  const known: Progress['known'] = {};
  for (const id of Object.keys(data.known ?? {})) known[`n5:${id}`] = true;
  const best: Progress['best'] = {};
  for (const [key, value] of Object.entries(data.best ?? {})) best[key.startsWith('kana:') ? key : `n5:${key}`] = value;
  return { known, unknown: {}, best };
}

function read(key: string): Partial<Progress> | null {
  const raw = localStorage.getItem(key);
  return raw ? (JSON.parse(raw) as Partial<Progress>) : null;
}

/** Các bộ đã chuyển sang chặng Cơ bản: đổi mã tiến độ theo (chạy lại nhiều lần vẫn vậy). */
export function migrateMoved(data: Progress): Progress {
  const keys = [...Object.keys(data.known), ...Object.keys(data.unknown), ...Object.keys(data.best)];
  if (!keys.some((k) => movedId(k) !== k)) return data;
  const known: Progress['known'] = {};
  for (const id of Object.keys(data.known)) known[movedId(id)] = true;
  const unknown: Progress['unknown'] = {};
  for (const id of Object.keys(data.unknown)) unknown[movedId(id)] = true;
  const best: Progress['best'] = {};
  for (const [key, value] of Object.entries(data.best)) best[movedId(key)] = value;
  return { known, unknown, best };
}

function load(): Progress {
  try {
    const data = read(STORAGE_KEY);
    // Bản v1 thì chuyển sang v2, giữ nguyên bản v1 trong máy.
    const old = data ? null : read(V1_KEY);
    const current: Progress = data ? { known: data.known ?? {}, unknown: data.unknown ?? {}, best: data.best ?? {} } : old ? migrateV1(old) : empty;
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

export function markOf(progress: Progress, id: string): Mark {
  return progress.known[id] ? 'known' : progress.unknown[id] ? 'unknown' : null;
}

/** Đặt dấu cho một từ; một từ chỉ mang một dấu. */
export function setMark(id: string, mark: Mark) {
  if (markOf(state, id) === mark) return;
  const known = { ...state.known };
  const unknown = { ...state.unknown };
  delete known[id];
  delete unknown[id];
  if (mark === 'known') known[id] = true;
  if (mark === 'unknown') unknown[id] = true;
  commit({ ...state, known, unknown });
}

/** Đã nhớ / chưa nhớ (flashcard, ô đánh dấu chữ Hán): bỏ "đã nhớ" thì tính là chưa thuộc. */
export function setKnown(id: string, known: boolean) {
  setMark(id, known ? 'known' : 'unknown');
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
  commit({ known: keep(state.known) as Progress['known'], unknown: keep(state.unknown) as Progress['unknown'], best: keep(state.best) });
}

/** Có tiến độ nào của cấp độ này không. */
export function hasLevelProgress(progress: Progress, level: string): boolean {
  const prefix = `${level}:`;
  return [...Object.keys(progress.known), ...Object.keys(progress.unknown), ...Object.keys(progress.best)].some((k) => k.startsWith(prefix));
}

export function countKnown(progress: Progress, wordIds: string[]): number {
  return wordIds.reduce((n, id) => n + (progress.known[id] ? 1 : 0), 0);
}

export function getProgress(): Progress {
  return state;
}

export function normalizeProgress(data: unknown): Progress {
  const d = (data && typeof data === 'object' ? data : {}) as Partial<Progress>;
  const obj = <T>(x: unknown) => (x && typeof x === 'object' ? (x as Record<string, T>) : {});
  return migrateMoved({ known: obj<true>(d.known), unknown: obj<true>(d.unknown), best: obj<number>(d.best) });
}

export function replaceProgress(next: Progress) {
  commit(next);
}

export function onProgressChange(cb: () => void): () => void {
  listeners.add(cb);
  return () => {
    listeners.delete(cb);
  };
}

export function emptyProgress(): Progress {
  return { known: {}, unknown: {}, best: {} };
}

export function countUnknown(progress: Progress, wordIds: string[]): number {
  return wordIds.reduce((n, id) => n + (progress.unknown[id] ? 1 : 0), 0);
}
