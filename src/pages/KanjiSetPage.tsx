import { useMemo, useState, type FormEvent, type KeyboardEvent } from 'react';
import { Breadcrumb } from '../components/Breadcrumb';
import { kanjiCard } from '../components/cards';
import { ChoiceQuiz } from '../components/ChoiceQuiz';
import { Flashcards } from '../components/Flashcards';
import { Link } from '../components/Link';
import { ProgressBar } from '../components/ProgressBar';
import { RichText } from '../components/RichText';
import { RevealBar, SelfCheckToggle, useSelfCheck, type Answer, type AnswerPart } from '../components/SelfCheck';
import { SpeakButton } from '../components/SpeakButton';
import { TabBar } from '../components/TabBar';
import { VoiceNotice } from '../components/VoiceNotice';
import { findKanjiSet } from '../data/level';
import type { Kanji, KanjiSet, Level } from '../data/types';
import { checkHanviet, checkReadings, type TypedResult } from '../lib/answer';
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

      {mode === 'danh-sach' && <KanjiList kanji={set.kanji} sessionKey={`${level.id}-kj-${set.slug}`} />}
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

/** Chấm bài tự điền của một chữ: Hán Việt, On, Kun (ô nào chữ không có thì không hỏi). Để trống hết thì chỉ mở đáp án. */
export function gradeKanji(k: Kanji, data: FormData): Answer | null {
  const get = (name: string) => data.get(name)?.toString().trim() ?? '';
  const parts: AnswerPart[] = [];
  if (k.hanviet) {
    const text = get('hv');
    parts.push({ label: 'Hán Việt', text, result: text ? checkHanviet(text, k.hanviet) : 'wrong' });
  }
  for (const [name, label, readings] of [
    ['on', 'On', k.on],
    ['kun', 'Kun', k.kun],
  ] as const) {
    if (readings.length === 0) continue;
    const text = get(name);
    if (!text) {
      parts.push({ label, text, result: 'wrong' });
      continue;
    }
    const r = checkReadings(text, readings);
    let note: string | undefined;
    if (r.result === 'close') note = r.matched < r.total ? `đúng ${r.matched}/${r.total} âm` : r.stray > 0 ? 'có âm gõ sai' : 'sai trường âm';
    parts.push({ label, text, result: r.result, note });
  }
  const filled = parts.filter((p) => p.text);
  if (filled.length === 0) return null;
  // Sai một ô là sai; đúng mọi ô (không bỏ trống ô nào) mới là đúng.
  let result: TypedResult = 'close';
  if (filled.some((p) => p.result === 'wrong')) result = 'wrong';
  else if (parts.every((p) => p.text && p.result === 'correct')) result = 'correct';
  return { text: filled.map((p) => p.text).join(' · '), result, parts };
}

const kanjiNotes = { correct: '→ Đã nhớ', wrong: '→ Chưa nhớ' };

/** sessionKey: tên phiên tự điền, để giữ kết quả đang làm khi đổi tab hoặc tải lại trang. */
export function KanjiList({ kanji, sessionKey }: { kanji: Kanji[]; sessionKey?: string }) {
  const progress = useProgress();
  const sc = useSelfCheck(sessionKey);
  return (
    <>
      <div className="toolbar">
        <SelfCheckToggle sc={sc} label="Ẩn âm đọc, tự điền Hán Việt, On, Kun để kiểm tra" />
      </div>
      {sc.on && (
        <p className="small muted kanji-check-hint">
          On, Kun gõ bằng kana hoặc romaji; chữ có nhiều âm thì gõ đủ, ngăn bằng dấu phẩy. Đúng hết thì chữ được đánh dấu Đã nhớ, sai thì Chưa nhớ.
        </p>
      )}
      <ul className="kanji-list">
        {kanji.map((k) => {
          const known = Boolean(progress.known[k.id]);
          const masked = sc.hidden(k.id);
          return (
            <li key={k.id} className={`card kanji-item ${known ? 'is-known' : ''}`}>
              <div className="kanji-left">
                <span className="kanji-no">{String(k.no).padStart(3, '0')}</span>
                <span className="jp kanji-char">{k.char}</span>
                {masked ? (
                  <span className="kanji-hv muted" aria-label="Âm Hán Việt đang ẩn">
                    ？
                  </span>
                ) : (
                  <span className="kanji-hv">{k.hanviet || <span className="muted small">quốc tự</span>}</span>
                )}
              </div>
              <div className="kanji-body">
                {masked ? (
                  <KanjiCheckForm
                    k={k}
                    onSubmit={(e) => {
                      const answer = sc.submit(e, k.id, (data) => gradeKanji(k, data));
                      if (answer?.result === 'correct') setKnown(k.id, true);
                      else if (answer?.result === 'wrong') setKnown(k.id, false);
                    }}
                    onReveal={() => sc.reveal(k.id)}
                  />
                ) : (
                  <>
                    {sc.on && <RevealBar answer={sc.answer(k.id)} onHide={() => sc.hide(k.id)} notes={kanjiNotes} hideLabel="Ẩn lại" />}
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
                  </>
                )}
              </div>
              <label className="known-toggle" title="Đánh dấu đã nhớ">
                <input type="checkbox" checked={known} onChange={(e) => setKnown(k.id, e.target.checked)} />
                <span>{known ? 'Đã nhớ' : 'Chưa nhớ'}</span>
              </label>
            </li>
          );
        })}
      </ul>
    </>
  );
}

/** Ô tự điền Hán Việt, On, Kun thay cho phần đang ẩn. Enter ở một ô thì sang ô kế, ở ô cuối thì chấm. */
function KanjiCheckForm({ k, onSubmit, onReveal }: { k: Kanji; onSubmit: (e: FormEvent<HTMLFormElement>) => void; onReveal: () => void }) {
  function nextField(e: KeyboardEvent<HTMLFormElement>) {
    if (e.key !== 'Enter' || e.nativeEvent.isComposing || !(e.target instanceof HTMLInputElement)) return;
    const inputs = [...e.currentTarget.querySelectorAll('input')];
    const i = inputs.indexOf(e.target);
    if (i >= 0 && i < inputs.length - 1) {
      e.preventDefault();
      inputs[i + 1].focus();
    }
  }
  const fields = [
    k.hanviet && { name: 'hv', label: 'Hán Việt', placeholder: 'Âm Hán Việt', jp: false },
    k.on.length > 0 && { name: 'on', label: 'On', placeholder: k.on.length > 1 ? `${k.on.length} âm, kana/romaji` : 'kana/romaji', jp: true },
    k.kun.length > 0 && { name: 'kun', label: 'Kun', placeholder: k.kun.length > 1 ? `${k.kun.length} âm, kana/romaji` : 'kana/romaji', jp: true },
  ].filter((f) => f !== false && f !== '');
  return (
    <form className="meaning-check kanji-check" onSubmit={onSubmit} onKeyDown={nextField}>
      <div className="kanji-check-fields">
        {fields.map((f) => (
          <label key={f.name} className="check-field kanji-field">
            <span className="kanji-field-label">{f.label}</span>
            <input
              name={f.name}
              placeholder={f.placeholder}
              autoComplete="off"
              className={f.jp ? 'jp' : ''}
              aria-label={`${f.label} của ${k.char}`}
            />
          </label>
        ))}
      </div>
      <div className="kanji-check-actions">
        <button type="submit" className="btn btn-primary btn-sm">
          Kiểm tra
        </button>
        <button type="button" className="link-btn check-reveal" onClick={onReveal}>
          Xem đáp án
        </button>
      </div>
    </form>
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
