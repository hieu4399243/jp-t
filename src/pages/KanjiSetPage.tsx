import { useMemo, useState } from 'react';
import { Breadcrumb } from '../components/Breadcrumb';
import { kanjiCard } from '../components/cards';
import { ChoiceQuiz } from '../components/ChoiceQuiz';
import { Flashcards } from '../components/Flashcards';
import { Link } from '../components/Link';
import { ProgressBar } from '../components/ProgressBar';
import { RichText } from '../components/RichText';
import { SpeakButton } from '../components/SpeakButton';
import { TabBar } from '../components/TabBar';
import { VoiceNotice } from '../components/VoiceNotice';
import { findKanjiSet } from '../data/level';
import type { Kanji, KanjiSet, Level } from '../data/types';
import { countKnown, recordScore, scoreKey, setKnown, useProgress } from '../lib/progress';
import { buildKanjiQuestions, kanjiQuizModes, type ChoiceQuestion, type KanjiQuizMode } from '../lib/quiz';
import type { VocabMode } from '../lib/router';
import { NotFound } from './NotFound';

const modes: { id: VocabMode; label: string }[] = [
  { id: 'danh-sach', label: '📋 Danh sách' },
  { id: 'flashcard', label: '🃏 Flashcard' },
  { id: 'trac-nghiem', label: '✅ Trắc nghiệm' },
];

export function KanjiSetPage({ level, slug, mode }: { level: Level; slug: string; mode: VocabMode }) {
  const set = findKanjiSet(level, slug);
  const progress = useProgress();
  if (!set) return <NotFound what="bộ chữ Hán" />;

  const ids = set.kanji.map((k) => k.id);
  const known = countKnown(progress, ids);
  const best = progress.best[scoreKey(level.id, 'kj', set.slug)];
  const { kanjiSets } = level;
  const idx = kanjiSets.indexOf(set);

  return (
    <>
      <Breadcrumb level={level} tab="chu-han">
        {set.title}
      </Breadcrumb>

      <header className="page-head">
        <span className="set-icon big jp" aria-hidden="true">
          {set.kanji[0]?.char}
        </span>
        <div className="page-head-text">
          <h1>{set.title}</h1>
          <p className="muted">
            Mỗi chữ gồm âm Hán Việt, âm On (đọc theo âm Hán, viết katakana), âm Kun (đọc theo nghĩa Nhật, viết hiragana) và từ ví dụ.
          </p>
          <div className="page-head-stats">
            <span>
              {set.kanji.length} chữ · Đã nhớ {known}/{set.kanji.length}
            </span>
            <ProgressBar value={known} max={set.kanji.length} label="Đã nhớ" />
            {best !== undefined && <span className="tag">Trắc nghiệm cao nhất {best}%</span>}
          </div>
        </div>
      </header>

      <TabBar active={mode} label="Chế độ học">
        {modes.map((m) => (
          <Link
            key={m.id}
            to={{ page: 'kanji', level: level.id, slug: set.slug, mode: m.id }}
            className={mode === m.id ? 'tab active' : 'tab'}
            aria-current={mode === m.id ? 'page' : undefined}
            replace
            keepScroll
          >
            {m.label}
          </Link>
        ))}
      </TabBar>

      <VoiceNotice />

      {mode === 'danh-sach' && <KanjiList kanji={set.kanji} />}
      {mode === 'flashcard' && <KanjiFlashcards key={set.slug} set={set} />}
      {mode === 'trac-nghiem' && <KanjiQuiz key={set.slug} level={level} set={set} />}

      <nav className="pager" aria-label="Chuyển bộ">
        {idx > 0 ? (
          <Link to={{ page: 'kanji', level: level.id, slug: kanjiSets[idx - 1].slug, mode }} className="card pager-link">
            <span className="muted small">← Bộ trước</span>
            <strong>{kanjiSets[idx - 1].title}</strong>
          </Link>
        ) : (
          <span />
        )}
        {idx < kanjiSets.length - 1 ? (
          <Link to={{ page: 'kanji', level: level.id, slug: kanjiSets[idx + 1].slug, mode }} className="card pager-link right">
            <span className="muted small">Bộ tiếp →</span>
            <strong>{kanjiSets[idx + 1].title}</strong>
          </Link>
        ) : (
          <span />
        )}
      </nav>
    </>
  );
}

export function KanjiList({ kanji }: { kanji: Kanji[] }) {
  const progress = useProgress();
  return (
    <ul className="kanji-list">
      {kanji.map((k) => {
        const known = Boolean(progress.known[k.id]);
        return (
          <li key={k.id} className={`card kanji-item ${known ? 'is-known' : ''}`}>
            <div className="kanji-left">
              <span className="kanji-no">{String(k.no).padStart(3, '0')}</span>
              <span className="jp kanji-char">{k.char}</span>
              <span className="kanji-hv">{k.hanviet || <span className="muted small">quốc tự</span>}</span>
            </div>
            <div className="kanji-body">
              {k.story && (
                <p className="kanji-story small">
                  <RichText text={k.story} />
                </p>
              )}
              <dl className="readings">
                <div>
                  <dt>On</dt>
                  <dd className="jp">{k.on.join('、') || '—'}</dd>
                </div>
                <div>
                  <dt>Kun</dt>
                  <dd className="jp">{k.kun.join('、') || '—'}</dd>
                </div>
              </dl>
              <ul className="kanji-words">
                {k.words.map((w) => (
                  <li key={w.word}>
                    <span className="jp kw-word">{w.word}</span>
                    <span className="jp kw-kana">{w.kana}</span>
                    <SpeakButton text={w.kana} size="sm" label={`Nghe ${w.word}`} />
                    <span className="kw-meaning">{w.meaning}</span>
                  </li>
                ))}
              </ul>
            </div>
            <label className="known-toggle" title="Đánh dấu đã nhớ">
              <input type="checkbox" checked={known} onChange={(e) => setKnown(k.id, e.target.checked)} />
              <span>{known ? 'Đã nhớ' : 'Chưa nhớ'}</span>
            </label>
          </li>
        );
      })}
    </ul>
  );
}

export function KanjiFlashcards({ set }: { set: KanjiSet }) {
  const cards = useMemo(() => set.kanji.map(kanjiCard), [set]);
  return <Flashcards cards={cards} unit="chữ" />;
}

/** saveScore: false với bộ ghép tạm (một ngày của lộ trình), vì điểm không gắn với bộ nào cố định. */
export function KanjiQuiz({ level, set, saveScore = true }: { level: Level; set: KanjiSet; saveScore?: boolean }) {
  const [mode, setMode] = useState<KanjiQuizMode>('han-viet');
  const [run, setRun] = useState<{ id: number; mode: KanjiQuizMode; full: boolean; questions: ChoiceQuestion[] } | null>(null);

  function start(m: KanjiQuizMode, onlyKeys: string[] | null) {
    // Câu sai có khoá dạng "n5:kj-012" hoặc "n5:kj-012-3": lấy lại đúng các chữ đó.
    const source = onlyKeys ? set.kanji.filter((k) => onlyKeys.some((key) => key === k.id || key.startsWith(`${k.id}-`))) : set.kanji;
    const questions = buildKanjiQuestions(source, [...set.kanji, ...level.kanji], m, source.length);
    setRun({ id: (run?.id ?? 0) + 1, mode: m, full: !onlyKeys, questions });
  }

  if (run) {
    return (
      <div className="card">
        <div className="quiz-head">
          <strong>Trắc nghiệm: {kanjiQuizModes.find((m) => m.id === run.mode)?.label}</strong>
          <button type="button" className="link-btn" onClick={() => setRun(null)}>
            ← Đổi kiểu bài
          </button>
        </div>
        <ChoiceQuiz
          key={run.id}
          questions={run.questions}
          onComplete={(c, n) => run.full && saveScore && recordScore(scoreKey(level.id, 'kj', set.slug), (c / n) * 100)}
          onRestart={(keys) => start(run.mode, keys)}
        />
      </div>
    );
  }

  return (
    <div className="card setup">
      <fieldset>
        <legend>Kiểu bài</legend>
        <div className="mode-grid">
          {kanjiQuizModes.map((m) => (
            <label key={m.id} className={`mode-option ${mode === m.id ? 'active' : ''}`}>
              <input type="radio" name="kanji-quiz-mode" checked={mode === m.id} onChange={() => setMode(m.id)} />
              <strong>{m.label}</strong>
              <span className="small muted">{m.desc}</span>
            </label>
          ))}
        </div>
      </fieldset>
      <button type="button" className="btn btn-primary btn-lg" onClick={() => start(mode, null)}>
        Bắt đầu
      </button>
    </div>
  );
}
