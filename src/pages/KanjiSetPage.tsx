import { useMemo, useState, type FormEvent, type KeyboardEvent } from 'react';
import { Breadcrumb } from '../components/Breadcrumb';
import { kanjiCard } from '../components/cards';
import { ChoiceQuiz } from '../components/ChoiceQuiz';
import { Flashcards } from '../components/Flashcards';
import { Link } from '../components/Link';
import { PartsQuiz } from '../components/PartsQuiz';
import { ProgressBar } from '../components/ProgressBar';
import { RichText } from '../components/RichText';
import { RevealBar, SelfCheckToggle, useSelfCheck, type Answer, type AnswerPart } from '../components/SelfCheck';
import { SpeakButton } from '../components/SpeakButton';
import { TabBar } from '../components/TabBar';
import { VoiceNotice } from '../components/VoiceNotice';
import { findKanjiSet, kanjiSetOf } from '../data/level';
import type { Kanji, KanjiSet, Level } from '../data/types';
import { checkHanviet, checkReadings, type TypedResult } from '../lib/answer';
import { countKnown, recordScore, scoreKey, setKnown, useProgress } from '../lib/progress';
import { buildKanjiQuestions, kanjiQuizModes, type ChoiceQuestion, type KanjiQuizMode } from '../lib/quiz';
import { shuffle } from '../lib/random';
import type { KanjiMode, KanjiTest } from '../lib/router';
import { buildPartsQuestions, pairOf, type PartsQuestion } from '../lib/strokes';
import { KanjiDetail } from './KanjiDetailPage';
import { NotFound } from './NotFound';

const modes: { id: KanjiMode; label: string }[] = [
  { id: 'danh-sach', label: '📋 Danh sách' },
  { id: 'go-de-nho', label: '✍️ Gõ để nhớ' },
  { id: 'flashcard', label: '🃏 Flashcard' },
  { id: 'trac-nghiem', label: '✅ Trắc nghiệm' },
];

export function KanjiSetPage({ level, slug, mode, char, test }: { level: Level; slug: string; mode: KanjiMode; char?: string; test?: KanjiTest }) {
  const set = findKanjiSet(level, slug);
  const progress = useProgress();
  if (!set) return <NotFound what="bộ chữ Hán" />;
  if (char) {
    const k = set.kanji.find((x) => x.char === char);
    return k ? (
      <KanjiDetail key={k.id} level={level} set={set} k={k} />
    ) : (
      <NotFound what="chữ Hán" message={`Nhóm ${set.title} không có chữ ${char}.`} />
    );
  }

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

      {mode === 'danh-sach' && <KanjiList level={level} kanji={set.kanji} sessionKey={`${level.id}-kj-${set.slug}`} />}
      {mode === 'go-de-nho' && <KanjiList key={set.slug} level={level} kanji={set.kanji} sessionKey={`${level.id}-kj-${set.slug}-go`} practice />}
      {mode === 'flashcard' && <KanjiFlashcards key={set.slug} set={set} />}
      {mode === 'trac-nghiem' && <KanjiQuiz key={`${set.slug}-${test ?? ''}`} level={level} set={set} initial={test} />}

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

/**
 * sessionKey: tên phiên tự điền, để giữ kết quả đang làm khi đổi tab hoặc tải lại trang.
 * practice: chế độ "Gõ để nhớ", luôn ẩn âm đọc để tự điền (không có ô bật tắt).
 */
export function KanjiList({ level, kanji, sessionKey, practice }: { level: Level; kanji: Kanji[]; sessionKey?: string; practice?: boolean }) {
  const progress = useProgress();
  const sc = useSelfCheck(sessionKey, practice);
  return (
    <>
      <div className="toolbar">
        <SelfCheckToggle sc={sc} label="Ẩn âm đọc, tự điền Hán Việt, On, Kun để kiểm tra" hideSwitch={practice} />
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
          const set = kanjiSetOf(level, k.id);
          return (
            <li key={k.id} className={`card kanji-item ${known ? 'is-known' : ''}`}>
              <div className="kanji-left">
                <span className="kanji-no">{String(k.no).padStart(3, '0')}</span>
                {set ? (
                  <Link
                    to={{ page: 'kanji', level: level.id, slug: set.slug, mode: 'danh-sach', char: k.char }}
                    className="jp kanji-char kanji-char-link"
                    title={`Xem chi tiết chữ ${k.char}: nét viết, thành phần, luyện viết`}
                  >
                    {k.char}
                  </Link>
                ) : (
                  <span className="jp kanji-char">{k.char}</span>
                )}
                {masked ? (
                  <span className="kanji-hv muted" aria-label="Âm Hán Việt đang ẩn">
                    ？
                  </span>
                ) : (
                  <>
                    <span className="kanji-hv">{k.hanviet || <span className="muted small">quốc tự</span>}</span>
                    {k.meaning && <span className="kanji-meaning small">{k.meaning}</span>}
                  </>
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

type KanjiTestMode = KanjiQuizMode | KanjiTest;

const TEST_SIZE = 20;

/** Kiểm tra tổng hợp: trộn các kiểu bài chọn đáp án, lần lượt từng kiểu, tối đa 20 câu. */
function mixedQuestions(set: KanjiSet, pool: Kanji[]): ChoiceQuestion[] {
  const byMode = kanjiQuizModes.map((m) =>
    shuffle(buildKanjiQuestions(set.kanji, pool, m.id, set.kanji.length).map((q) => ({ ...q, key: `${m.id}:${q.key}` }))),
  );
  const out: ChoiceQuestion[] = [];
  for (let i = 0; out.length < TEST_SIZE && byMode.some((qs) => i < qs.length); i++)
    for (const qs of byMode) if (qs[i] && out.length < TEST_SIZE) out.push(qs[i]);
  return shuffle(out);
}

const extraModes: { id: KanjiTest; label: string; desc: string }[] = [
  { id: 'tong-hop', label: 'Kiểm tra tổng hợp', desc: `Trộn mọi kiểu bài, tối đa ${TEST_SIZE} câu` },
  { id: 'ghep', label: 'Ghép thành phần', desc: 'Đọc âm Hán Việt và nghĩa, chọn hai mảnh ghép thành chữ' },
];

interface Run {
  id: number;
  mode: KanjiTestMode;
  /** Lượt làm đầy đủ thì mới lưu điểm; lượt "ôn câu sai" thì không. */
  full: boolean;
  questions: ChoiceQuestion[];
  parts: PartsQuestion[];
}

/**
 * saveScore: false với bộ ghép tạm (một ngày của lộ trình), vì điểm không gắn với bộ nào cố định.
 * initial: mở thẳng một bài (từ nút "Kiểm tra · 20 câu", "Ghép thành phần" của thẻ nhóm).
 */
export function KanjiQuiz({ level, set, saveScore = true, initial }: { level: Level; set: KanjiSet; saveScore?: boolean; initial?: KanjiTest }) {
  // pool phải có trước useState: mở thẳng một bài thì câu hỏi được tạo ngay lúc khởi tạo.
  const pool = [...set.kanji, ...level.kanji];
  const pairCount = set.kanji.filter((k) => pairOf(k.char)).length;
  const [mode, setMode] = useState<KanjiTestMode>(initial ?? 'han-viet');
  const [run, setRun] = useState<Run | null>(() => (initial ? build(initial, 1) : null));

  function build(m: KanjiTestMode, id: number): Run {
    if (m === 'ghep') return { id, mode: m, full: true, questions: [], parts: buildPartsQuestions(set.kanji, level.kanji, set.kanji.length) };
    const questions = m === 'tong-hop' ? mixedQuestions(set, pool) : buildKanjiQuestions(set.kanji, pool, m, set.kanji.length);
    return { id, mode: m, full: true, questions, parts: [] };
  }

  function start(m: KanjiTestMode, onlyKeys: string[] | null) {
    const id = (run?.id ?? 0) + 1;
    // Làm lại câu sai: giữ nguyên các câu đó.
    if (onlyKeys && run)
      setRun({
        id,
        mode: m,
        full: false,
        questions: run.questions.filter((q) => onlyKeys.includes(q.key)),
        parts: run.parts.filter((q) => onlyKeys.includes(q.key)),
      });
    else setRun(build(m, id));
  }

  function complete(c: number, n: number) {
    if (run?.full && saveScore) recordScore(scoreKey(level.id, 'kj', set.slug), (c / n) * 100);
  }

  if (run) {
    const label = [...kanjiQuizModes, ...extraModes].find((m) => m.id === run.mode)?.label;
    return (
      <div className="card">
        <div className="quiz-head">
          <strong>
            {run.mode === 'tong-hop' || run.mode === 'ghep' ? label : `Trắc nghiệm: ${label}`}
            {run.mode === 'tong-hop' && ` · ${run.questions.length} câu`}
          </strong>
          <button type="button" className="link-btn" onClick={() => setRun(null)}>
            ← Đổi kiểu bài
          </button>
        </div>
        {run.mode === 'ghep' ? (
          <PartsQuiz key={run.id} questions={run.parts} onComplete={complete} onRestart={(keys) => start(run.mode, keys)} />
        ) : (
          <ChoiceQuiz key={run.id} questions={run.questions} onComplete={complete} onRestart={(keys) => start(run.mode, keys)} />
        )}
      </div>
    );
  }

  return (
    <div className="card setup">
      <fieldset>
        <legend>Kiểu bài</legend>
        <div className="mode-grid">
          {[...extraModes, ...kanjiQuizModes].map((m) => {
            const disabled = m.id === 'ghep' && pairCount === 0;
            return (
              <label key={m.id} className={`mode-option ${mode === m.id ? 'active' : ''} ${disabled ? 'is-disabled' : ''}`}>
                <input type="radio" name="kanji-quiz-mode" checked={mode === m.id} onChange={() => setMode(m.id)} disabled={disabled} />
                <strong>{m.label}</strong>
                <span className="small muted">
                  {m.id === 'ghep' ? (pairCount ? `${m.desc} · ${pairCount} chữ` : 'Nhóm này không có chữ ghép từ hai mảnh') : m.desc}
                </span>
              </label>
            );
          })}
        </div>
      </fieldset>
      <button type="button" className="btn btn-primary btn-lg" onClick={() => start(mode, null)}>
        Bắt đầu
      </button>
    </div>
  );
}
