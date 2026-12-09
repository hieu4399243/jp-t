import { useMemo, useState, type FormEvent, type KeyboardEvent } from 'react';
import { Flashcards, type FlashCard } from '../components/Flashcards';
import { Link } from '../components/Link';
import { SpeakButton } from '../components/SpeakButton';
import { defaultTab, setOfWord } from '../data/level';
import { findLevel, levels } from '../data/levels';
import type { Level } from '../data/types';
import { normalizeKana } from '../lib/answer';
import { addNote, removeNote, useNotebook, type NoteEntry } from '../lib/notebook';
import { toRomaji } from '../lib/romaji';
import { hubRoute } from '../lib/router';
import { buildIndex, suggest, type Suggestion } from '../lib/suggest';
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

/** level: cấp đang học lúc mở sổ tay (có thì đường dẫn quay về cấp đó). */
export function NotebookPage({ level }: { level?: Level }) {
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
        {level && (
          <>
            <Link to={hubRoute(level.id, defaultTab(level))}>{level.label}</Link>
            <span aria-hidden="true">›</span>
          </>
        )}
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

type FieldId = 'word' | 'kana' | 'meaning';

let suggestIndex: ReturnType<typeof buildIndex> | null = null;
/** Dựng chỉ mục gợi ý ở lần đầu cần dùng, không làm chậm lúc mở web. */
function getIndex() {
  return (suggestIndex ??= buildIndex(levels));
}

const fieldInfo: Record<FieldId, { label: string; placeholder: string; jp?: boolean; required?: boolean }> = {
  word: { label: 'Từ (kanji hoặc kana)', placeholder: '例: 学生', jp: true, required: true },
  kana: { label: 'Cách đọc (kana hoặc romaji)', placeholder: 'がくせい / gakusei', jp: true },
  meaning: { label: 'Nghĩa tiếng Việt', placeholder: 'học sinh', required: true },
};

function AddForm() {
  const notes = useNotebook();
  const [values, setValues] = useState<Record<FieldId, string>>({ word: '', kana: '', meaning: '' });
  const [note, setNote] = useState('');
  const [active, setActive] = useState<FieldId | null>(null);
  const [highlight, setHighlight] = useState(-1);
  const [closed, setClosed] = useState(false);
  const [picked, setPicked] = useState<Suggestion | null>(null);
  const [message, setMessage] = useState<{ ok: boolean; text: string } | null>(null);
  const { word, kana, meaning } = values;

  const suggestions = useMemo(
    () => (active && !closed ? suggest(getIndex(), active === 'meaning' ? 'meaning' : 'jp', values[active]) : []),
    [active, closed, values],
  );

  function change(field: FieldId, value: string) {
    setValues((v) => ({ ...v, [field]: value }));
    setClosed(false);
    setHighlight(-1);
  }

  /** Chọn một gợi ý: điền đủ từ, cách đọc, nghĩa. */
  function pick(s: Suggestion) {
    setValues({ word: s.word, kana: s.kana, meaning: s.meaning });
    setPicked(s);
    setClosed(true);
    setHighlight(-1);
  }

  function onKeyDown(e: KeyboardEvent<HTMLInputElement>) {
    if (suggestions.length === 0) return;
    if (e.key === 'ArrowDown') {
      e.preventDefault();
      setHighlight((h) => (h + 1) % suggestions.length);
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      setHighlight((h) => (h <= 0 ? suggestions.length - 1 : h - 1));
    } else if (e.key === 'Enter' && highlight >= 0) {
      e.preventDefault();
      pick(suggestions[highlight]);
    } else if (e.key === 'Escape') setClosed(true);
  }

  /** Từ đang điền đúng là một từ có sẵn (chọn từ gợi ý, hoặc tự gõ khớp) thì lưu kèm mã từ gốc. */
  function sourceId(): string | undefined {
    const same = (x: { word: string; kana: string; meaning: string }) =>
      word.trim() === x.word && kana.trim() === x.kana && meaning.trim() === x.meaning;
    if (picked && same(picked)) return picked.id;
    const match = lookup(word);
    return match && same(match) ? match.id : undefined;
  }

  function submit(e: FormEvent) {
    e.preventDefault();
    const ok = addNote({ word, kana, meaning, note, source: sourceId() });
    setMessage(ok ? { ok, text: `Đã thêm “${word.trim()}” vào sổ tay.` } : { ok, text: `“${word.trim()}” đã có trong sổ tay.` });
    if (ok) {
      setValues({ word: '', kana: '', meaning: '' });
      setNote('');
      setPicked(null);
      setClosed(true);
    }
  }

  const inNotebook = (s: Suggestion) => notes.some((n) => (s.id && n.source === s.id) || (n.word === s.word && n.kana === s.kana));

  function field(id: FieldId) {
    const info = fieldInfo[id];
    const listId = `goi-y-${id}`;
    const show = active === id && suggestions.length > 0;
    return (
      <div className="note-field">
        <label>
          <span>{info.label}</span>
          <input
            className={info.jp ? 'jp' : undefined}
            value={values[id]}
            onChange={(e) => change(id, e.target.value)}
            onFocus={() => {
              setActive(id);
              setHighlight(-1);
            }}
            // Đóng chậm một chút để chạm vào gợi ý trên điện thoại vẫn kịp chọn.
            onBlur={() => setTimeout(() => setActive((a) => (a === id ? null : a)), 150)}
            onKeyDown={onKeyDown}
            placeholder={info.placeholder}
            required={info.required}
            autoComplete="off"
            role="combobox"
            aria-autocomplete="list"
            aria-expanded={show}
            aria-controls={listId}
            aria-activedescendant={show && highlight >= 0 ? `${listId}-${highlight}` : undefined}
          />
        </label>
        {show && (
          <ul className="suggest-list" id={listId} role="listbox" aria-label="Gợi ý từ có sẵn">
            {suggestions.map((s, i) => (
              <li
                key={s.key}
                id={`${listId}-${i}`}
                role="option"
                aria-selected={i === highlight}
                className={`suggest-item ${i === highlight ? 'active' : ''}`}
                onMouseDown={(e) => e.preventDefault()}
                onMouseEnter={() => setHighlight(i)}
                onClick={() => pick(s)}
              >
                <div className="suggest-top">
                  <span className="jp suggest-word">{s.word}</span>
                  {s.kana !== s.word && <span className="jp suggest-kana">{s.kana}</span>}
                  {inNotebook(s) && <span className="tag">Đã có trong sổ</span>}
                </div>
                <div className="suggest-meaning">{s.meaning}</div>
                <div className="suggest-from">{s.from}</div>
              </li>
            ))}
          </ul>
        )}
      </div>
    );
  }

  return (
    <form className="card note-form" onSubmit={submit}>
      <h2>Thêm từ</h2>
      <p className="small muted note-hint">Gõ cách đọc (kana hoặc romaji), chữ Hán hoặc nghĩa: chọn từ gợi ý để điền sẵn cả từ, cách đọc và nghĩa.</p>
      <div className="note-fields">
        {field('word')}
        {field('kana')}
        {field('meaning')}
        <div className="note-field">
          <label>
            <span>Ghi chú (không bắt buộc)</span>
            <input value={note} onChange={(e) => setNote(e.target.value)} placeholder="hay nhầm với…" />
          </label>
        </div>
      </div>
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
