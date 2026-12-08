import type { Word } from '../data/types';
import { noteOfWord, setAutoNote, toggleWordNote, useAutoNote, useNotebook } from '../lib/notebook';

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

/** Ô tick: tự đưa từ làm sai trong trắc nghiệm vào sổ tay. Ghi nhớ cho mọi bộ từ. */
export function AutoNoteToggle() {
  const on = useAutoNote();
  return (
    <label className={`check auto-note ${on ? 'is-on' : ''}`} title="Câu nào làm sai thì từ đó tự vào Sổ tay từ khó">
      <input type="checkbox" checked={on} onChange={(e) => setAutoNote(e.target.checked)} /> 📒 Tự lưu từ làm sai vào sổ tay
    </label>
  );
}
