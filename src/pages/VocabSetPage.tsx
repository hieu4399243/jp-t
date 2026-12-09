import { useMemo, useState } from 'react';
import { Breadcrumb } from '../components/Breadcrumb';
import { ChoiceQuiz } from '../components/ChoiceQuiz';
import { wordCard } from '../components/cards';
import { Flashcards } from '../components/Flashcards';
import { Link } from '../components/Link';
import { AutoNoteToggle } from '../components/NoteButton';
import { ProgressBar } from '../components/ProgressBar';
import { TypingQuiz } from '../components/TypingQuiz';
import { VoiceNotice } from '../components/VoiceNotice';
import { WordList } from '../components/WordList';
import { findSet } from '../data/level';
import type { Level, VocabSet, Word } from '../data/types';
import { noteIfAuto } from '../lib/notebook';
import { countKnown, recordScore, scoreKey, useProgress } from '../lib/progress';
import { buildVocabQuestions, vocabModeLabel, vocabQuizModes, type ChoiceQuestion, type VocabQuizMode } from '../lib/quiz';
import { sample } from '../lib/random';
import type { VocabMode } from '../lib/router';
import { NotFound } from './NotFound';

export const vocabModes: { id: VocabMode; label: string }[] = [
  { id: 'danh-sach', label: '📋 Danh sách' },
  { id: 'flashcard', label: '🃏 Flashcard' },
  { id: 'trac-nghiem', label: '✅ Trắc nghiệm' },
];

export function VocabSetPage({ level, slug, mode }: { level: Level; slug: string; mode: VocabMode }) {
  const set = findSet(level, slug);
  const progress = useProgress();
  if (!set) return <NotFound what="bộ từ vựng" />;

  const known = countKnown(
    progress,
    set.words.map((w) => w.id),
  );
  const best = progress.best[scoreKey(level.id, 'tv', set.slug)];
  const siblings = level.vocabSets.filter((s) => s.part === set.part && s.slug !== set.slug);

  return (
    <>
      <Breadcrumb level={level} tab={set.part === 'co-ban' ? 'co-ban' : 'tu-vung'}>
        {set.title}
      </Breadcrumb>

      <header className="page-head">
        <span className="set-icon big" aria-hidden="true">
          {set.icon}
        </span>
        <div className="page-head-text">
          <h1>
            {set.title} <span className="jp muted">{set.titleJp}</span>
          </h1>
          {set.description && <p className="muted">{set.description}</p>}
          <div className="page-head-stats">
            <span>
              {set.words.length} từ · Đã thuộc {known}/{set.words.length}
            </span>
            <ProgressBar value={known} max={set.words.length} label="Đã thuộc" />
            {best !== undefined && <span className="tag">Trắc nghiệm cao nhất {best}%</span>}
          </div>
        </div>
      </header>

      <nav className="tabs" aria-label="Chế độ học">
        {vocabModes.map((m) => (
          <Link
            key={m.id}
            to={{ page: 'vocab', level: level.id, slug: set.slug, mode: m.id }}
            className={mode === m.id ? 'tab active' : 'tab'}
            aria-current={mode === m.id ? 'page' : undefined}
            replace
            keepScroll
          >
            {m.label}
          </Link>
        ))}
      </nav>

      <VoiceNotice />

      {mode === 'danh-sach' && <WordList words={set.words} />}
      {mode === 'flashcard' && <SetFlashcards key={set.slug} set={set} />}
      {mode === 'trac-nghiem' && <VocabQuiz key={set.slug} level={level} set={set} />}

      {siblings.length > 0 && (
        <section className="siblings">
          <h2 className="group-title">Học tiếp</h2>
          <div className="chips">
            {siblings.map((s) => (
              <Link key={s.slug} to={{ page: 'vocab', level: level.id, slug: s.slug, mode }} className="chip">
                {s.icon} {s.title}
              </Link>
            ))}
          </div>
        </section>
      )}
    </>
  );
}

export function SetFlashcards({ set }: { set: VocabSet }) {
  // Giữ nguyên mảng thẻ giữa các lần vẽ để Flashcards không xáo lại bộ thẻ.
  const cards = useMemo(() => set.words.map(wordCard), [set]);
  return <Flashcards cards={cards} />;
}

interface Run {
  id: number;
  mode: VocabQuizMode;
  /** Lượt làm đầy đủ thì mới lưu điểm; lượt "ôn câu sai" thì không. */
  full: boolean;
  questions: ChoiceQuestion[];
  words: Word[];
}

/** saveScore: false với bộ ghép tạm (Từ chưa thuộc), vì điểm không gắn với bộ nào cố định. */
export function VocabQuiz({ level, set, saveScore = true }: { level: Level; set: VocabSet; saveScore?: boolean }) {
  const quizModes = vocabQuizModes(set);
  const [mode, setMode] = useState<VocabQuizMode>(quizModes[0].id);
  const [count, setCount] = useState(10);
  const [run, setRun] = useState<Run | null>(null);

  function start(m: VocabQuizMode, onlyIds: string[] | null) {
    const source = onlyIds ? set.words.filter((w) => onlyIds.includes(w.id)) : set.words;
    const n = onlyIds ? source.length : Math.min(count, source.length);
    const next: Run = { id: (run?.id ?? 0) + 1, mode: m, full: !onlyIds, questions: [], words: [] };
    if (m === 'go-tu') next.words = sample(source, n);
    // Đáp án nhiễu vẫn lấy từ cả bộ (và kho chung) dù chỉ ôn lại câu sai.
    else next.questions = buildVocabQuestions(source, [...set.words, ...level.words], m, n);
    setRun(next);
  }

  function answered(key: string, correct: boolean) {
    const w = correct ? undefined : set.words.find((x) => x.id === key);
    if (w) noteIfAuto(w);
  }

  function complete(correct: number, total: number) {
    if (run?.full && saveScore) recordScore(scoreKey(level.id, 'tv', set.slug), (correct / total) * 100);
  }

  if (run) {
    const label = vocabModeLabel(run.mode);
    return (
      <div className="card">
        <div className="quiz-head">
          <strong>Trắc nghiệm: {label}</strong>
          <button type="button" className="link-btn" onClick={() => setRun(null)}>
            ← Đổi kiểu bài
          </button>
        </div>
        {run.mode === 'go-tu' ? (
          <TypingQuiz key={run.id} words={run.words} onComplete={complete} onRestart={(ids) => start(run.mode, ids)} onAnswer={answered} />
        ) : (
          <ChoiceQuiz key={run.id} questions={run.questions} onComplete={complete} onRestart={(ids) => start(run.mode, ids)} onAnswer={answered} />
        )}
      </div>
    );
  }

  const counts = [10, 20, set.words.length].filter((n, i, a) => n <= set.words.length && a.indexOf(n) === i);

  return (
    <div className="card setup">
      <fieldset>
        <legend>Kiểu bài</legend>
        <div className="mode-grid">
          {quizModes.map((m) => (
            <label key={m.id} className={`mode-option ${mode === m.id ? 'active' : ''}`}>
              <input type="radio" name="quiz-mode" checked={mode === m.id} onChange={() => setMode(m.id)} />
              <strong>{m.label}</strong>
              <span className="small muted">{m.desc}</span>
            </label>
          ))}
        </div>
      </fieldset>
      <fieldset>
        <legend>Số câu</legend>
        <div className="segmented" role="group">
          {counts.map((n) => (
            <button key={n} type="button" className={count === n ? 'active' : ''} onClick={() => setCount(n)}>
              {n === set.words.length ? `Tất cả (${n})` : `${n} câu`}
            </button>
          ))}
        </div>
      </fieldset>
      <AutoNoteToggle />
      <button type="button" className="btn btn-primary btn-lg" onClick={() => start(mode, null)}>
        Bắt đầu
      </button>
      <p className="muted small">Mẹo: dùng phím 1–4 để chọn đáp án và Enter để sang câu tiếp.</p>
    </div>
  );
}
