import { useMemo, useState } from 'react';
import { ChoiceQuiz } from '../components/ChoiceQuiz';
import { Link } from '../components/Link';
import { SpeakButton } from '../components/SpeakButton';
import { VoiceNotice } from '../components/VoiceNotice';
import { findLesson, grammarLessons } from '../data/grammar';
import type { GrammarLesson } from '../data/types';
import { recordScore, useProgress } from '../lib/progress';
import { buildGrammarQuestions } from '../lib/quiz';
import { NotFound } from './NotFound';

export function GrammarPage({ id }: { id: number }) {
  const lesson = findLesson(id);
  if (!lesson) return <NotFound what="bài ngữ pháp" />;
  // key: đổi bài thì làm mới trạng thái bài tập.
  return <Lesson key={lesson.id} lesson={lesson} />;
}

function Lesson({ lesson }: { lesson: GrammarLesson }) {
  const progress = useProgress();
  const [run, setRun] = useState({ id: 0, keys: null as string[] | null });
  const best = progress.best[`np:${lesson.id}`];
  const questions = useMemo(() => {
    const all = buildGrammarQuestions(lesson);
    return run.keys ? all.filter((q) => run.keys!.includes(q.key)) : all;
  }, [lesson, run.keys]);
  const idx = grammarLessons.findIndex((l) => l.id === lesson.id);
  const prev = grammarLessons[idx - 1];
  const next = grammarLessons[idx + 1];

  return (
    <>
      <nav className="breadcrumb" aria-label="Vị trí">
        <Link to={{ page: 'hub', tab: 'tu-vung', script: 'hiragana' }}>Góc học tập</Link>
        <span aria-hidden="true">›</span>
        <Link to={{ page: 'hub', tab: 'ngu-phap', script: 'hiragana' }}>Ngữ pháp</Link>
        <span aria-hidden="true">›</span>
        <span aria-current="page">Bài {lesson.id}</span>
      </nav>

      <header className="page-head">
        <span className="lesson-no big">Bài {lesson.id}</span>
        <div className="page-head-text">
          <h1>{lesson.title}</h1>
          <p className="muted">
            Cấp độ {lesson.level}
            {best !== undefined && <span className="tag">Điểm cao nhất {best}%</span>}
          </p>
        </div>
      </header>

      <div className="pattern-box">
        <div className="jp pattern">{lesson.pattern}</div>
        <div className="pattern-meaning">→ {lesson.meaning}</div>
      </div>

      <VoiceNotice />

      <section className="card">
        <h2>Giải thích</h2>
        <ul className="notes">
          {lesson.notes.map((n, i) => (
            <li key={i} className="jp-mixed">
              {n}
            </li>
          ))}
        </ul>
      </section>

      <section className="card">
        <h2>Ví dụ</h2>
        <ul className="examples">
          {lesson.examples.map((e, i) => (
            <li key={i}>
              <div className="jp ex-jp">
                {e.jp} <SpeakButton text={e.jp} size="sm" label="Nghe câu ví dụ" />
              </div>
              <div className="muted">{e.vi}</div>
            </li>
          ))}
        </ul>
      </section>

      <section className="card">
        <h2>Luyện tập</h2>
        <p className="muted small">Chọn đáp án đúng điền vào chỗ trống ＿＿.</p>
        <ChoiceQuiz
          key={run.id}
          questions={questions}
          onComplete={(c, n) => !run.keys && recordScore(`np:${lesson.id}`, (c / n) * 100)}
          onRestart={(keys) => setRun((r) => ({ id: r.id + 1, keys }))}
        />
      </section>

      <nav className="pager" aria-label="Chuyển bài">
        {prev ? (
          <Link to={{ page: 'grammar', id: prev.id }} className="card pager-link">
            <span className="muted small">← Bài trước</span>
            <strong>{prev.title}</strong>
          </Link>
        ) : (
          <span />
        )}
        {next ? (
          <Link to={{ page: 'grammar', id: next.id }} className="card pager-link right">
            <span className="muted small">Bài tiếp →</span>
            <strong>{next.title}</strong>
          </Link>
        ) : (
          <span />
        )}
      </nav>
    </>
  );
}
