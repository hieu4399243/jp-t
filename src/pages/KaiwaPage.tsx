import { useMemo, useState, type FormEvent } from 'react';
import { Breadcrumb } from '../components/Breadcrumb';
import { Flashcards, type FlashCard } from '../components/Flashcards';
import { LessonMedia } from '../components/LessonMedia';
import { Link } from '../components/Link';
import { ListeningPractice } from '../components/ListeningPractice';
import { ProgressBar } from '../components/ProgressBar';
import { plainText, RichText } from '../components/RichText';
import { SpeakButton } from '../components/SpeakButton';
import { TabBar } from '../components/TabBar';
import { findKaiwa } from '../data/level';
import type { Example, KaiwaItem, KaiwaLesson, Level } from '../data/types';
import { useFurigana } from '../lib/furigana';
import { bestMatch, kaiwaId, type AnswerMatch } from '../lib/kaiwa';
import { markOf, setMark, useProgress } from '../lib/progress';
import type { KaiwaMode } from '../lib/router';
import { NotFound } from './NotFound';

const modes: { id: KaiwaMode; label: string }[] = [
  { id: 'danh-sach', label: 'Cả bài' },
  { id: 'tu-tra-loi', label: 'Tự trả lời' },
  { id: 'flashcard', label: 'Flashcard' },
];

/** Một bài hội thoại: điểm ngữ pháp rồi các câu hỏi kèm câu trả lời mẫu; học bằng cả bài, tự gõ câu trả lời, hoặc flashcard. */
export function KaiwaPage({ level, id, mode }: { level: Level; id: string; mode: KaiwaMode }) {
  const lesson = findKaiwa(level, id);
  const progress = useProgress();
  const [furigana, setFurigana] = useFurigana();
  const [showVi, setShowVi] = useState(true);
  if (!lesson) return <NotFound what="bài hội thoại" />;
  const list = level.kaiwa ?? [];
  const idx = list.indexOf(lesson);
  const prev = list[idx - 1];
  const next = list[idx + 1];
  const ids = lesson.items.map((_, i) => kaiwaId(level.id, lesson.id, i));
  const known = ids.filter((k) => progress.known[k]).length;

  return (
    <>
      <Breadcrumb level={level} tab="hoi-thoai">
        Bài {lesson.id}
      </Breadcrumb>

      <header className="page-head">
        <span className="lesson-no big">{lesson.id}</span>
        <div className="page-head-text">
          <h1>{lesson.title}</h1>
          <p className="muted">Kaiwa bài {lesson.id} · Minna no Nihongo</p>
          <div className="page-head-stats">
            <span>
              {lesson.items.length} câu · Đã nhớ {known}/{lesson.items.length}
            </span>
            <ProgressBar value={known} max={lesson.items.length} label="Đã nhớ" />
          </div>
        </div>
      </header>

      <TabBar active={mode} label="Chế độ học">
        {modes.map((m) => (
          <Link
            key={m.id}
            to={{ page: 'kaiwa', level: level.id, id: lesson.id, mode: m.id }}
            className={mode === m.id ? 'tab active' : 'tab'}
            aria-current={mode === m.id ? 'page' : undefined}
            replace
            keepScroll
          >
            {m.label}
          </Link>
        ))}
      </TabBar>

      <div className={`reading kaiwa${furigana ? '' : ' no-furigana'}${showVi ? '' : ' hide-vi'}`}>
        {/* key: sang bài khác thì tắt trình phát của bài cũ; đổi chế độ học vẫn nghe tiếp. */}
        {lesson.media.length > 0 && <LessonMedia key={lesson.id} media={lesson.media} />}
        {lesson.listening?.map((l) => <ListeningPractice key={l.id} lesson={l} />)}
        {mode !== 'flashcard' && <Grammar lesson={lesson} />}

        <div className="toolbar reading-toolbar kaiwa-toolbar">
          <label className="check">
            <input type="checkbox" checked={furigana} onChange={(e) => setFurigana(e.target.checked)} /> Hiện furigana
          </label>
          <label className="check">
            <input type="checkbox" checked={showVi} onChange={(e) => setShowVi(e.target.checked)} />{' '}
            {mode === 'danh-sach' ? 'Hiện nghĩa tiếng Việt' : 'Hiện nghĩa câu hỏi'}
          </label>
        </div>

        {mode === 'danh-sach' && (
          <ol className="kaiwa-list">
            {lesson.items.map((item, i) => (
              <ListCard key={i} no={i + 1} id={ids[i]} item={item} showVi={showVi} />
            ))}
          </ol>
        )}

        {mode === 'tu-tra-loi' && (
          <>
            <p className="notice small">
              Đọc hoặc nghe câu hỏi, gõ câu trả lời bằng tiếng Nhật (chữ Hán hay kana đều được) rồi so với câu mẫu: phần câu mẫu có trong câu của bạn
              tô xanh. Câu mẫu chỉ là một cách trả lời, trả lời khác mà đúng ý vẫn được; tự đánh dấu Đã nhớ khi bạn nói được.
            </p>
            <ol className="kaiwa-list">
              {lesson.items.map((item, i) => (
                <AnswerCard key={i} no={i + 1} id={ids[i]} item={item} showVi={showVi} />
              ))}
            </ol>
          </>
        )}

        {mode === 'flashcard' && <KaiwaFlashcards level={level.id} lesson={lesson} />}
      </div>

      <nav className="pager" aria-label="Chuyển bài">
        {prev ? (
          <Link to={{ page: 'kaiwa', level: level.id, id: prev.id, mode }} className="card pager-link">
            <span className="muted small">← Bài {prev.id}</span>
            <strong>{prev.title}</strong>
          </Link>
        ) : (
          <span />
        )}
        {next ? (
          <Link to={{ page: 'kaiwa', level: level.id, id: next.id, mode }} className="card pager-link right">
            <span className="muted small">Bài {next.id} →</span>
            <strong>{next.title}</strong>
          </Link>
        ) : (
          <span />
        )}
      </nav>
    </>
  );
}

function Grammar({ lesson }: { lesson: KaiwaLesson }) {
  if (lesson.grammar.length === 0 && lesson.notes.length === 0) return null;
  return (
    <section className="card kaiwa-grammar" aria-labelledby="diem-ngu-phap">
      <h2 id="diem-ngu-phap">Điểm ngữ pháp</h2>
      <dl className="kaiwa-points">
        {lesson.grammar.map((g, i) => (
          <div key={i} className="kaiwa-point">
            <dt className="jp">
              <RichText text={g.pattern} />
            </dt>
            <dd className="jp-mixed">
              <RichText text={g.meaning} />
            </dd>
          </div>
        ))}
      </dl>
      {lesson.notes.map((n, i) => (
        <p key={i} className="kaiwa-note small jp-mixed">
          <RichText text={n} />
        </p>
      ))}
    </section>
  );
}

function Notes({ notes }: { notes: string[] }) {
  return (
    <>
      {notes.map((n, i) => (
        <p key={i} className="kaiwa-note small jp-mixed">
          <RichText text={n} />
        </p>
      ))}
    </>
  );
}

function KaiwaLine({ line, answer, showVi = true, match }: { line: Example; answer?: boolean; showVi?: boolean; match?: AnswerMatch }) {
  return (
    <div className={answer ? 'kaiwa-line kaiwa-a' : 'kaiwa-line'}>
      <div className="kaiwa-text">
        {answer && <span className="kaiwa-tag">Trả lời mẫu{match && ` · giống ${match.score}%`}</span>}
        <p className="jp kaiwa-jp">{match ? <Matched match={match} /> : <RichText text={line.jp} />}</p>
        {showVi && <p className="kaiwa-vi">{line.vi}</p>}
        {line.note && <Notes notes={[line.note]} />}
      </div>
      <SpeakButton text={plainText(line.jp)} size="sm" label={answer ? 'Nghe câu trả lời' : 'Nghe câu hỏi'} />
    </div>
  );
}

/** Câu mẫu tô màu theo kết quả so: phần có trong câu người học gõ, phần còn thiếu. */
function Matched({ match }: { match: AnswerMatch }) {
  return (
    <>
      {match.segments.map((s, i) => {
        const cls = s.hit === null ? undefined : s.hit ? 'ans-hit' : 'ans-miss';
        return s.reading ? (
          <ruby key={i} className={cls}>
            {s.text}
            <rp>(</rp>
            <rt>{s.reading}</rt>
            <rp>)</rp>
          </ruby>
        ) : (
          <span key={i} className={cls}>
            {s.text}
          </span>
        );
      })}
    </>
  );
}

/** Nút Chưa nhớ / Đã nhớ của một câu (dùng chung tiến độ với flashcard); bấm lại nút đang chọn để bỏ dấu. */
function MarkToggle({ id, no }: { id: string; no: number }) {
  const progress = useProgress();
  const mark = markOf(progress, id);
  return (
    <div className="mark-toggle kaiwa-mark" role="group" aria-label={`Đánh dấu câu ${no}`}>
      <button
        type="button"
        className={`mark-btn mark-unknown ${mark === 'unknown' ? 'active' : ''}`}
        aria-pressed={mark === 'unknown'}
        onClick={() => setMark(id, mark === 'unknown' ? null : 'unknown')}
      >
        Chưa nhớ
      </button>
      <button
        type="button"
        className={`mark-btn mark-known ${mark === 'known' ? 'active' : ''}`}
        aria-pressed={mark === 'known'}
        onClick={() => setMark(id, mark === 'known' ? null : 'known')}
      >
        Đã nhớ
      </button>
    </div>
  );
}

function ListCard({ no, id, item, showVi }: { no: number; id: string; item: KaiwaItem; showVi: boolean }) {
  return (
    <li className="card kaiwa-item">
      <span className="kaiwa-no" aria-hidden="true">
        {no}
      </span>
      <div className="kaiwa-body">
        <KaiwaLine line={item} showVi={showVi} />
        <Notes notes={item.notes} />
        {item.answers.map((a, i) => (
          <KaiwaLine key={i} line={a} answer showVi={showVi} />
        ))}
        <MarkToggle id={id} no={no} />
      </div>
    </li>
  );
}

function AnswerCard({ no, id, item, showVi }: { no: number; id: string; item: KaiwaItem; showVi: boolean }) {
  const [text, setText] = useState('');
  const [checked, setChecked] = useState(false);
  const typed = text.trim();
  const best = useMemo(() => (checked && typed ? bestMatch(typed, item.answers) : null), [checked, typed, item]);

  const submit = (e: FormEvent) => {
    e.preventDefault();
    setChecked(true);
  };

  return (
    <li className="card kaiwa-item">
      <span className="kaiwa-no" aria-hidden="true">
        {no}
      </span>
      <div className="kaiwa-body">
        <KaiwaLine line={item} showVi={showVi} />
        <Notes notes={item.notes} />
        {!checked ? (
          <form className="kaiwa-form" onSubmit={submit}>
            <input
              className="kaiwa-input jp"
              lang="ja"
              value={text}
              onChange={(e) => setText(e.target.value)}
              placeholder="Gõ câu trả lời của bạn…"
              aria-label={`Câu trả lời của bạn cho câu ${no}`}
              autoComplete="off"
              spellCheck={false}
            />
            <button type="submit" className="btn btn-primary btn-sm">
              {typed ? 'So với câu mẫu' : 'Xem câu mẫu'}
            </button>
          </form>
        ) : (
          <>
            {typed && (
              <div className="kaiwa-mine">
                <span className="kaiwa-tag kaiwa-tag-mine">Câu của bạn</span>
                <p className="jp kaiwa-jp">{typed}</p>
              </div>
            )}
            {item.answers.map((a, i) => (
              <KaiwaLine key={i} line={a} answer match={best?.answer === a ? best.match : undefined} />
            ))}
            <div className="kaiwa-after">
              <button type="button" className="link-btn" onClick={() => setChecked(false)}>
                {typed ? 'Sửa câu trả lời' : 'Che lại để tự trả lời'}
              </button>
              <MarkToggle id={id} no={no} />
            </div>
          </>
        )}
      </div>
    </li>
  );
}

/** Thẻ chốt theo bài (không theo tiến độ, nút bật tắt): đổi thẻ là Flashcards xáo lại từ đầu. Nghĩa câu hỏi ẩn bằng CSS (.hide-vi). */
function KaiwaFlashcards({ level, lesson }: { level: string; lesson: KaiwaLesson }) {
  const cards: FlashCard[] = useMemo(
    () =>
      lesson.items.map((item, i) => ({
        id: kaiwaId(level, lesson.id, i),
        speak: plainText(item.jp),
        front: (
          <div className="side kaiwa-card">
            <div className="jp kaiwa-card-q">
              <RichText text={item.jp} />
            </div>
            <div className="muted kaiwa-card-vi">{item.vi}</div>
            <Notes notes={item.notes} />
            <div className="card-actions">
              <SpeakButton text={plainText(item.jp)} label="Nghe câu hỏi" />
            </div>
          </div>
        ),
        back: (
          <div className="side kaiwa-card">
            {item.answers.map((a, j) => (
              <div key={j} className="kaiwa-card-answer">
                <div className="jp kaiwa-card-a">
                  <RichText text={a.jp} />
                </div>
                <div className="muted">{a.vi}</div>
                {a.note && <Notes notes={[a.note]} />}
                <SpeakButton text={plainText(a.jp)} size="sm" label="Nghe câu trả lời" />
              </div>
            ))}
          </div>
        ),
      })),
    [level, lesson],
  );
  return <Flashcards cards={cards} unit="câu" hint="Bấm để xem câu trả lời mẫu" />;
}
