import type { Word } from '../data/types';
import { noteOfWord, toggleWordNote, useNotebook } from '../lib/notebook';

/** Nút lưu một từ vào Sổ tay từ khó (bấm lần nữa để bỏ). */
export function NoteButton({ word }: { word: Word }) {
  const saved = Boolean(noteOfWord(useNotebook(), word.id));
  const label = saved ? `Bỏ “${word.word}” khỏi sổ tay` : `Lưu “${word.word}” vào sổ tay từ khó`;
  return (
    <button
      type="button"
      className={`note-btn ${saved ? 'is-saved' : ''}`}
      onClick={(e) => {
        e.stopPropagation();
        toggleWordNote(word);
      }}
      aria-pressed={saved}
      aria-label={label}
      title={label}
    >
      <svg viewBox="0 0 24 24" aria-hidden="true">
        <path
          d="M6 3h12a1 1 0 0 1 1 1v17l-7-4-7 4V4a1 1 0 0 1 1-1z"
          fill={saved ? 'currentColor' : 'none'}
          stroke="currentColor"
          strokeWidth="1.8"
          strokeLinejoin="round"
        />
      </svg>
      <span>{saved ? 'Đã lưu' : 'Lưu'}</span>
    </button>
  );
}
