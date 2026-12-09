import { useSyncExternalStore } from 'react';
import type { Word } from '../data/types';
import { movedId } from './migrate';

/**
 * Sổ tay từ khó: những từ người học lưu lại để ôn riêng, lưu trong localStorage.
 * Từ lưu từ danh sách từ vựng có `source` là mã từ gốc ("n5:danh-tu-12");
 * từ tự nhập thì không có `source`.
 */
export interface NoteEntry {
  id: string;
  word: string;
  kana: string;
  meaning: string;
  note?: string;
  source?: string;
  addedAt: number;
}

const STORAGE_KEY = 'jpt-notebook-v1';
const empty: NoteEntry[] = [];

/** Kiểm tra dữ liệu sổ tay (từ máy hoặc từ tài khoản), bỏ mục hỏng. */
export function normalizeNotes(data: unknown): NoteEntry[] {
  if (!Array.isArray(data)) return [];
  return (
    data
      .filter((e): e is NoteEntry => Boolean(e) && typeof e.id === 'string' && typeof e.word === 'string' && typeof e.meaning === 'string')
      // Từ thuộc các bộ đã chuyển sang chặng Cơ bản: đổi mã nguồn theo.
      .map((e) => (e.source && movedId(e.source) !== e.source ? { ...e, source: movedId(e.source) } : e))
  );
}

function load(): NoteEntry[] {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    return raw ? normalizeNotes(JSON.parse(raw)) : [];
  } catch {
    return empty;
  }
}

let state: NoteEntry[] = typeof localStorage === 'undefined' ? empty : load();
const listeners = new Set<() => void>();

function commit(next: NoteEntry[]) {
  state = next;
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  } catch {
    // Bộ nhớ đầy hoặc chế độ riêng tư: vẫn giữ trong phiên hiện tại.
  }
  listeners.forEach((l) => l());
}

function subscribe(cb: () => void) {
  listeners.add(cb);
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

// ─── Đồng bộ với tài khoản (lib/cloud) ─────────────────────────────────────

export function getNotes(): NoteEntry[] {
  return state;
}

/** Thay toàn bộ sổ tay (dữ liệu tải từ tài khoản, hoặc xoá khi đăng xuất). */
export function replaceNotes(next: NoteEntry[]) {
  commit(next);
}

/** Báo mỗi khi sổ tay đổi trong tab này. */
export function onNotesChange(cb: () => void): () => void {
  listeners.add(cb);
  return () => {
    listeners.delete(cb);
  };
}

export function useNotebook(): NoteEntry[] {
  return useSyncExternalStore(subscribe, () => state);
}

function newId(): string {
  return `so-tay-${Date.now().toString(36)}${Math.random().toString(36).slice(2, 6)}`;
}

/** Thêm một từ (mới nhất lên đầu). Trùng cả cách viết lẫn cách đọc thì bỏ qua và trả về false. */
export function addNote(entry: Omit<NoteEntry, 'id' | 'addedAt'>): boolean {
  const word = entry.word.trim();
  const kana = entry.kana.trim() || word;
  if (!word || !entry.meaning.trim()) return false;
  if (state.some((e) => (entry.source && e.source === entry.source) || (e.word === word && e.kana === kana))) return false;
  const note = entry.note?.trim();
  commit([{ ...entry, word, kana, meaning: entry.meaning.trim(), note: note || undefined, id: newId(), addedAt: Date.now() }, ...state]);
  return true;
}

export function removeNote(id: string) {
  commit(state.filter((e) => e.id !== id));
}

export function noteOfWord(list: NoteEntry[], wordId: string): NoteEntry | undefined {
  return list.find((e) => e.source === wordId);
}

/** Lưu hoặc bỏ một từ vựng khỏi sổ tay. */
export function toggleWordNote(w: Word) {
  const found = noteOfWord(state, w.id);
  if (found) removeNote(found.id);
  else addNote({ word: w.word, kana: w.kana, meaning: w.meaning, note: w.note, source: w.id });
}

// ─── Tự lưu từ chưa nhớ ─────────────────────────────────────────────────────

const AUTO_KEY = 'jpt-notebook-auto';
let auto = typeof localStorage !== 'undefined' && localStorage.getItem(AUTO_KEY) === '1';
const autoListeners = new Set<() => void>();

function subscribeAuto(cb: () => void) {
  autoListeners.add(cb);
  return () => {
    autoListeners.delete(cb);
  };
}

/** Bật thì từ làm sai trong trắc nghiệm được tự thêm vào sổ tay. */
export function useAutoNote(): boolean {
  return useSyncExternalStore(subscribeAuto, () => auto);
}

export function setAutoNote(on: boolean) {
  auto = on;
  try {
    localStorage.setItem(AUTO_KEY, on ? '1' : '0');
  } catch {
    // Không lưu được thì vẫn giữ trong phiên hiện tại.
  }
  autoListeners.forEach((l) => l());
}

/** Thêm một từ vựng vào sổ tay (đã có thì thôi). */
export function saveWordNote(w: Word) {
  if (noteOfWord(state, w.id)) return;
  addNote({ word: w.word, kana: w.kana, meaning: w.meaning, note: w.note, source: w.id });
}

/** Thêm từ vào sổ tay nếu đang bật tự lưu (dùng cho câu trắc nghiệm làm sai). */
export function noteIfAuto(w: Word) {
  if (auto) saveWordNote(w);
}
