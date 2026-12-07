import { useSyncExternalStore } from 'react';

/**
 * Tiến độ học lưu trong localStorage của trình duyệt (không cần tài khoản).
 * - known: các từ đã đánh dấu "đã nhớ"
 * - best: điểm cao nhất (%) theo khóa, ví dụ "tv:chao-hoi", "np:3", "kana:hiragana"
 */
export interface Progress {
  known: Record<string, true>;
  best: Record<string, number>;
}

const STORAGE_KEY = 'jpt-progress-v1';
const empty: Progress = { known: {}, best: {} };

function load(): Progress {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return empty;
    const data = JSON.parse(raw) as Partial<Progress>;
    return { known: data.known ?? {}, best: data.best ?? {} };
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

export function resetProgress() {
  commit({ known: {}, best: {} });
}

export function countKnown(progress: Progress, wordIds: string[]): number {
  return wordIds.reduce((n, id) => n + (progress.known[id] ? 1 : 0), 0);
}
