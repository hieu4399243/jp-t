import { useMemo, useState, type FormEvent } from 'react';
import { Flashcards, type FlashCard } from '../components/Flashcards';
import { Link } from '../components/Link';
import { SpeakButton } from '../components/SpeakButton';
import { setOfWord } from '../data/level';
import { findLevel, levels } from '../data/levels';
import { normalizeKana } from '../lib/answer';
import { addNote, removeNote, useNotebook, type NoteEntry } from '../lib/notebook';
import { toRomaji } from '../lib/romaji';
import { fold } from '../lib/text';

const allWords = levels.flatMap((l) => l.words);
const isKana = /^[ぁ-ゖァ-ヺー～・/\s]+$/;

/** Từ có sẵn trong dữ liệu khớp với chữ người học vừa gõ, để điền sẵn cách đọc và nghĩa. */
function lookup(text: string) {
  const t = text.trim();
  if (!t) return undefined;
  return allWords.find((w) => w.word === t || w.word.split('/').includes(t) || normalizeKana(w.kana) === normalizeKana(t));
}

/** Tên bộ từ của một từ đã lưu từ danh sách, ví dụ "N5 · Danh từ". */
function sourceOf(e: NoteEntry): { text: string; level: string; slug: string } | undefined {
  if (!e.source) return undefined;
  const level = findLevel(e.source.split(':')[0]);
  const set = level && setOfWord(level, e.source);
  return level && set ? { text: `${level.label} · ${set.title}`, level: level.id, slug: set.slug } : undefined;
}

function noteCard(e: NoteEntry): FlashCard {
  const romaji = isKana.test(e.kana) ? toRomaji(e.kana) : '';
  return {
    id: e.source ?? e.id,
    speak: e.kana,
    jp: (
      <div className="side">
        <div className="jp card-word">{e.word}</div>
        <SpeakButton text={e.kana} />
      </div>
    ),
    jpBack: (
      <div className="side">
        {e.word !== e.kana && <div className="jp card-kana">{e.kana}</div>}
        {romaji && <div className="card-romaji">{romaji}</div>}
        <div className="card-meaning big">{e.meaning}</div>
        {e.note && <div className="muted small">{e.note}</div>}
      </div>
    ),
    vi: (
      <div className="side">
        <div className="card-meaning big">{e.meaning}</div>
      </div>
    ),
    viBack: (
      <div className="side">
        <div className="jp card-word">{e.word}</div>
        {e.word !== e.kana && <div className="jp card-kana">{e.kana}</div>}
        <SpeakButton text={e.kana} />
      </div>
    ),
  };
}

type Mode = 'danh-sach' | 'flashcard';

export function NotebookPage() {
  const notes = useNotebook();
  const [mode, setMode] = useState<Mode>('danh-sach');
  const [query, setQuery] = useState('');
  const cards = useMemo(() => notes.map(noteCard), [notes]);
  const shown = useMemo(() => {
    const q = fold(query.trim());
    if (!q) return notes;
    return notes.filter((e) => e.word.includes(query.trim()) || e.kana.includes(query.trim()) || fold(e.meaning).includes(q));
  }, [notes, query]);

  return (
    <>
      <nav className="breadcrumb" aria-label="Vị trí">
        <Link to={{ page: 'home' }}>Trang chủ</Link>
        <span aria-hidden="true">›</span>
        <span aria-current="page">Sổ tay từ khó</span>
      </nav>

      <header className="page-head">
        <span className="set-icon big" aria-hidden="true">
          📒
        </span>
        <div className="page-head-text">
          <h1>
            Sổ tay từ khó <span className="jp muted">単語帳</span>
          </h1>
          <p className="muted">
            Nơi gom những từ bạn chưa nhớ. Bấm nút <strong>Lưu</strong> cạnh mỗi từ khi học, hoặc tự nhập từ ở dưới. Ôn lại bằng flashcard.
          </p>
          <div className="page-head-stats">
            <span className="tag">{notes.length} từ trong sổ</span>
          </div>
        </div>
      </header>

      <AddForm />

      <nav className="tabs" aria-label="Chế độ ôn">
        <button type="button" className={mode === 'danh-sach' ? 'tab active' : 'tab'} onClick={() => setMode('danh-sach')}>
          📋 Danh sách
        </button>
        <button
          type="button"
          className={mode === 'flashcard' ? 'tab active' : 'tab'}
          onClick={() => setMode('flashcard')}
          disabled={notes.length === 0}
        >
          🃏 Flashcard
        </button>
      </nav>

      {notes.length === 0 ? (
        <div className="empty notebook-empty">
          <p className="big-symbol">📒</p>
          <p>
            Sổ tay đang trống. Khi học một bộ từ, bấm <strong>Lưu</strong> cạnh từ bạn chưa nhớ, hoặc nhập từ ở khung phía trên.
          </p>
        </div>
      ) : mode === 'flashcard' ? (
        <Flashcards cards={cards} />
      ) : (
        <>
          {notes.length > 5 && (
            <div className="search">
              <input
                type="search"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Tìm trong sổ tay…"
                aria-label="Tìm trong sổ tay"
              />
            </div>
          )}
          <ul className="words notebook-list">
            {shown.map((e) => {
              const src = sourceOf(e);
              const romaji = isKana.test(e.kana) ? toRomaji(e.kana) : '';
              return (
                <li key={e.id} className="word note-item">
                  <div className="word-main">
                    <div className="word-head">
                      <span className="jp word-text">{e.word}</span>
                      <SpeakButton text={e.kana} size="sm" />
                    </div>
                    {e.word !== e.kana && <div className="jp word-kana">{e.kana}</div>}
                    {romaji && <div className="word-romaji">{romaji}</div>}
                  </div>
                  <div className="word-body">
                    <div className="word-meaning">{e.meaning}</div>
                    {e.note && <div className="muted small">{e.note}</div>}
                    <div className="small muted">
                      {src ? <Link to={{ page: 'vocab', level: src.level, slug: src.slug, mode: 'danh-sach' }}>{src.text}</Link> : 'Tự nhập'}
                    </div>
                  </div>
                  <button type="button" className="link-btn note-remove" onClick={() => removeNote(e.id)} aria-label={`Xoá “${e.word}” khỏi sổ tay`}>
                    Xoá
                  </button>
                </li>
              );
            })}
          </ul>
          {shown.length === 0 && <p className="empty">Không có từ nào khớp “{query.trim()}”.</p>}
        </>
      )}
    </>
  );
}

function AddForm() {
  const [word, setWord] = useState('');
  const [kana, setKana] = useState('');
  const [meaning, setMeaning] = useState('');
  const [note, setNote] = useState('');
  const [message, setMessage] = useState<{ ok: boolean; text: string } | null>(null);
  const match = lookup(word);
  const filled = match && kana === match.kana && meaning === match.meaning;

  function submit(e: FormEvent) {
    e.preventDefault();
    const ok = addNote({ word, kana, meaning, note, source: filled ? match.id : undefined });
    setMessage(ok ? { ok, text: `Đã thêm “${word.trim()}” vào sổ tay.` } : { ok, text: `“${word.trim()}” đã có trong sổ tay.` });
    if (ok) {
      setWord('');
      setKana('');
      setMeaning('');
      setNote('');
    }
  }

  return (
    <form className="card note-form" onSubmit={submit}>
      <h2>Thêm từ</h2>
      <div className="note-fields">
        <label>
          <span>Từ (kanji hoặc kana)</span>
          <input className="jp" value={word} onChange={(e) => setWord(e.target.value)} placeholder="例: 学生" required />
        </label>
        <label>
          <span>Cách đọc (kana)</span>
          <input className="jp" value={kana} onChange={(e) => setKana(e.target.value)} placeholder="がくせい" />
        </label>
        <label>
          <span>Nghĩa tiếng Việt</span>
          <input value={meaning} onChange={(e) => setMeaning(e.target.value)} placeholder="học sinh" required />
        </label>
        <label>
          <span>Ghi chú (không bắt buộc)</span>
          <input value={note} onChange={(e) => setNote(e.target.value)} placeholder="hay nhầm với…" />
        </label>
      </div>
      {match && !filled && (
        <p className="note-suggest small">
          Có trong dữ liệu: <span className="jp">{match.word}</span> ({match.kana}) – {match.meaning}{' '}
          <button
            type="button"
            className="link-btn"
            onClick={() => {
              setKana(match.kana);
              setMeaning(match.meaning);
            }}
          >
            Điền sẵn
          </button>
        </p>
      )}
      <div className="note-actions">
        <button type="submit" className="btn btn-primary btn-3d">
          + Thêm vào sổ
        </button>
        {message && (
          <span className={`small ${message.ok ? 'note-ok' : 'note-bad'}`} role="status">
            {message.text}
          </span>
        )}
      </div>
    </form>
  );
}
