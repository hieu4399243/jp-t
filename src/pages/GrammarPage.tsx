import { useState } from 'react';
import { Breadcrumb } from '../components/Breadcrumb';
import { ChoiceQuiz } from '../components/ChoiceQuiz';
import { Link } from '../components/Link';
import { plainText, RichText } from '../components/RichText';
import { CheckForm, RevealBar, SelfCheckToggle, useSelfCheck } from '../components/SelfCheck';
import { SpeakButton } from '../components/SpeakButton';
import { VoiceNotice } from '../components/VoiceNotice';
import { findSection, sectionsOf } from '../data/level';
import type { Example, GrammarPattern, GrammarPoint, GrammarSection, Level, Table } from '../data/types';
import { recordScore, scoreKey, useProgress } from '../lib/progress';
import { buildGrammarQuestions, grammarModesFor, type ChoiceQuestion, type GrammarQuizMode } from '../lib/quiz';
import { dialogLines } from '../lib/text';
import { NotFound } from './NotFound';

export function GrammarPage({ level, id }: { level: Level; id: string }) {
  const section = findSection(level, id);
  if (!section) return <NotFound what="bài ngữ pháp" />;
  // key: đổi bài thì làm mới trạng thái bài tập.
  return <Section key={section.id} level={level} section={section} />;
}

function Section({ level, section }: { level: Level; section: GrammarSection }) {
  const progress = useProgress();
  const best = progress.best[scoreKey(level.id, 'np', section.id)];
  const review = level.grammarReview?.sections.includes(section) ? level.grammarReview : undefined;
  const part = review ?? level.grammarParts.find((p) => p.id === section.part);
  const list = review?.sections ?? level.grammarSections;
  const idx = list.indexOf(section);
  const prev = list[idx - 1];
  const next = list[idx + 1];
  const hasQuiz = grammarModesFor(section).length > 0;
  const sc = useSelfCheck(`${level.id}-np-${section.id}`);

  return (
    <>
      <Breadcrumb level={level} tab="ngu-phap">
        {section.title}
      </Breadcrumb>

      <header className="page-head">
        <span className="lesson-no big jp">{section.tag}</span>
        <div className="page-head-text">
          <h1>{section.title}</h1>
          <p className="muted">
            {part?.title}
            {section.patterns.length > 0 && ` · ${section.patterns.length} mẫu`}
            {best !== undefined && <span className="tag">Điểm cao nhất {best}%</span>}
          </p>
        </div>
      </header>

      <VoiceNotice />

      {section.intro.map((t, i) => (
        <p key={i} className="intro jp-mixed">
          <RichText text={t} />
        </p>
      ))}

      {section.tables.map((t, i) => (
        <GrammarTable key={i} table={t} />
      ))}

      {section.patterns.length > 0 && (
        <>
          <div className="toolbar">
            <SelfCheckToggle sc={sc} />
          </div>
          <ol className="patterns">
            {section.patterns.map((p) => (
              <li key={p.no} className="card pattern-card" id={`mau-${p.no}`}>
                <div className="pattern-head">
                  <span className="pattern-no">{section.part === 'tro-tu' ? p.no : `Mẫu ${p.no}`}</span>
                  <div className="jp pattern">
                    <RichText text={p.pattern} />
                  </div>
                </div>
                {sc.hidden(p.no) ? (
                  // Ẩn cả nghĩa lẫn ghi chú cách dùng (ghi chú gợi ý nghĩa).
                  <CheckForm
                    label={`Nghĩa của mẫu ${plainText(p.pattern)}`}
                    onSubmit={(e) => sc.check(e, p.no, plainText(p.meaning))}
                    onReveal={() => sc.reveal(p.no)}
                  />
                ) : (
                  <>
                    {sc.on && <RevealBar answer={sc.answer(p.no)} onHide={() => sc.hide(p.no)} />}
                    <div className="pattern-meaning">
                      → <RichText text={p.meaning} />
                    </div>
                    {p.note && (
                      <p className="pattern-note small jp-mixed">
                        <RichText text={p.note} />
                      </p>
                    )}
                    {p.forms && <Forms forms={p.forms} />}
                  </>
                )}
                <PatternBody pattern={p} selfCheck={sc.on} hidePoints={sc.hidden(p.no)} />
              </li>
            ))}
          </ol>
        </>
      )}

      {hasQuiz && (
        <section className="card">
          <h2>Luyện tập</h2>
          <GrammarQuiz level={level} section={section} />
        </section>
      )}

      <nav className="pager" aria-label="Chuyển bài">
        {prev ? (
          <Link to={{ page: 'grammar', level: level.id, id: prev.id }} className="card pager-link">
            <span className="muted small">← Bài trước</span>
            <strong>{prev.title}</strong>
          </Link>
        ) : (
          <span />
        )}
        {next ? (
          <Link to={{ page: 'grammar', level: level.id, id: next.id }} className="card pager-link right">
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

/**
 * Phần thân của một mẫu: bảng, câu ví dụ, giải thích (sách N3 đặt giải thích trước câu ví dụ), bảng cuối, bài dịch.
 * selfCheck: đang tự kiểm tra thì ẩn bản dịch câu ví dụ; hidePoints: mẫu đang bị che nghĩa thì ẩn cả phần giải thích
 * vì nó gợi ý nghĩa.
 */
function PatternBody({ pattern: p, selfCheck, hidePoints }: { pattern: GrammarPattern; selfCheck: boolean; hidePoints: boolean }) {
  // key: bật/tắt chế độ thì ẩn lại mọi bản dịch câu ví dụ.
  const examples = p.examples.length > 0 && <Examples key={String(selfCheck)} examples={p.examples} hideVi={selfCheck} />;
  const points = p.points && !hidePoints && <Points points={p.points} />;
  return (
    <>
      {p.tables?.map((t, i) => (
        <GrammarTable key={i} table={t} inPattern />
      ))}
      {p.pointsFirst ? (
        <>
          {points}
          {examples}
        </>
      ) : (
        <>
          {examples}
          {points}
        </>
      )}
      {p.endTables?.map((t, i) => (
        <GrammarTable key={i} table={t} inPattern />
      ))}
      {p.practice && <Practice items={p.practice} />}
    </>
  );
}

/** Khung "cách kết hợp": mỗi dòng một công thức. */
function Forms({ forms }: { forms: string[] }) {
  return (
    <div className="pattern-forms">
      <span className="forms-label">Cách kết hợp</span>
      <ul>
        {forms.map((f, i) => (
          <li key={i} className="jp-mixed">
            <RichText text={f} />
          </li>
        ))}
      </ul>
    </div>
  );
}

/** Bài dịch sang tiếng Nhật: đọc câu tiếng Việt, tự dịch rồi bấm xem đáp án tham khảo. */
function Practice({ items }: { items: Example[] }) {
  const [shown, setShown] = useState<Record<number, boolean>>({});
  const toggle = (i: number) => setShown((s) => ({ ...s, [i]: !s[i] }));
  const allShown = items.every((_, i) => shown[i]);
  return (
    <section className="practice">
      <div className="practice-head">
        <h3>Dịch sang tiếng Nhật</h3>
        <button
          type="button"
          className="link-btn"
          onClick={() => setShown(allShown ? {} : Object.fromEntries(items.map((_, i) => [i, true])))}
        >
          {allShown ? 'Ẩn đáp án' : 'Xem tất cả đáp án'}
        </button>
      </div>
      <ol className="practice-list">
        {items.map((e, i) => (
          <li key={i}>
            <div>
              {e.label && <span className="ex-label">{e.label}</span>} {e.vi}
            </div>
            {shown[i] ? (
              <div className="jp practice-answer">
                <ExampleText text={e.jp} /> <SpeakButton text={e.jp} size="sm" label="Nghe đáp án" />{' '}
                <button type="button" className="link-btn ex-toggle" onClick={() => toggle(i)}>
                  Ẩn
                </button>
              </div>
            ) : (
              <button type="button" className="link-btn ex-toggle" onClick={() => toggle(i)}>
                Xem đáp án
              </button>
            )}
          </li>
        ))}
      </ol>
    </section>
  );
}

/** inPattern: bảng nằm trong thẻ của một mẫu (tiêu đề nhỏ hơn, không viền thẻ riêng). */
export function GrammarTable({ table, inPattern }: { table: Table; inPattern?: boolean }) {
  const [head, ...rows] = table.rows;
  const Title = inPattern ? 'h3' : 'h2';
  return (
    <section className={inPattern ? 'pattern-table' : 'card table-card'}>
      <Title>{table.title}</Title>
      <div className="table-scroll">
        <table className="grammar-table">
          <thead>
            <tr>
              {head?.map((c, i) => (
                <th key={i} scope="col">
                  <RichText text={c} />
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {rows.map((r, i) => (
              <tr key={i}>
                {r.map((c, j) =>
                  j === 0 ? (
                    <th key={j} scope="row" className="jp-mixed">
                      <RichText text={c} />
                    </th>
                  ) : (
                    <td key={j} className="jp-mixed" data-label={head?.[j]}>
                      <RichText text={c} />
                    </td>
                  ),
                )}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </section>
  );
}

/** Câu ví dụ; câu hội thoại "A: …　B: …" hiện mỗi lượt lời một dòng. */
function ExampleText({ text }: { text: string }) {
  const lines = dialogLines(text);
  if (lines.length < 2) return <span>{text}</span>;
  return (
    <span className="ex-lines">
      {lines.map((l, i) => (
        <span key={i}>{l}</span>
      ))}
    </span>
  );
}

/** hideVi: chế độ tự kiểm tra, bản dịch câu ẩn đi, bấm để xem và bấm để ẩn lại. */
function Examples({ examples, hideVi }: { examples: Example[]; hideVi?: boolean }) {
  const [shown, setShown] = useState<Record<number, boolean>>({});
  const toggle = (i: number) => setShown((s) => ({ ...s, [i]: !s[i] }));
  return (
    <ul className="examples">
      {examples.map((e, i) => (
        <li key={i}>
          <div className="jp ex-jp">
            {e.label && <span className="ex-label">{e.label}</span>}
            <ExampleText text={e.jp} /> <SpeakButton text={e.jp} size="sm" label="Nghe câu ví dụ" />
          </div>
          {e.vi &&
            (!hideVi ? (
              <div className="muted">
                <ExampleText text={e.vi} />
              </div>
            ) : shown[i] ? (
              <div className="muted">
                <ExampleText text={e.vi} />{' '}
                <button type="button" className="link-btn ex-toggle" onClick={() => toggle(i)}>
                  Ẩn
                </button>
              </div>
            ) : (
              <button type="button" className="link-btn ex-toggle" onClick={() => toggle(i)}>
                Xem nghĩa câu
              </button>
            ))}
        </li>
      ))}
    </ul>
  );
}

/** Phần giải thích cách dùng của một mẫu: mỗi ý một dòng, ý bắt đầu bằng ☆ là lưu ý; câu ví dụ riêng của ý hiện ngay dưới. */
function Points({ points }: { points: GrammarPoint[] }) {
  return (
    <ul className="points">
      {points.map((pt, i) => {
        const caution = pt.text.startsWith('☆');
        return (
          <li key={i} className={caution ? 'point caution' : 'point'}>
            {pt.text && (
              <div className="jp-mixed">
                <RichText text={caution ? pt.text.replace(/^☆\s*/, '') : pt.text} />
              </div>
            )}
            {pt.examples.length > 0 && (
              <ul className="point-examples">
                {pt.examples.map((e, j) => (
                  <li key={j}>
                    <span className={`ex-label ${e.label === '×' || e.label === '？' ? 'bad' : ''}`}>{e.label ?? '例'}</span>
                    <span className="jp">{e.jp}</span>
                    {e.vi && <span className="muted small"> {e.vi}</span>}
                  </li>
                ))}
              </ul>
            )}
          </li>
        );
      })}
    </ul>
  );
}

function GrammarQuiz({ level, section }: { level: Level; section: GrammarSection }) {
  const modes = grammarModesFor(section);
  const [mode, setMode] = useState<GrammarQuizMode>(modes[0].id);
  const [run, setRun] = useState<{ id: number; mode: GrammarQuizMode; full: boolean; questions: ChoiceQuestion[] } | null>(null);
  const review = level.grammarReview?.sections;
  const partSections = review?.includes(section) ? review : sectionsOf(level, section.part);

  function start(m: GrammarQuizMode, keys: string[] | null) {
    const all = buildGrammarQuestions(section, partSections, m, 1000);
    const questions = keys ? all.filter((q) => keys.includes(q.key)) : all.slice(0, 10);
    setRun({ id: (run?.id ?? 0) + 1, mode: m, full: !keys, questions });
  }

  if (run) {
    return (
      <>
        <div className="quiz-head">
          <strong>{modes.find((m) => m.id === run.mode)?.label}</strong>
          <button type="button" className="link-btn" onClick={() => setRun(null)}>
            ← Đổi kiểu bài
          </button>
        </div>
        <ChoiceQuiz
          key={run.id}
          questions={run.questions}
          onComplete={(c, n) => run.full && recordScore(scoreKey(level.id, 'np', section.id), (c / n) * 100)}
          onRestart={(keys) => start(run.mode, keys)}
        />
      </>
    );
  }

  return (
    <div className="setup">
      <fieldset>
        <legend>Kiểu bài</legend>
        <div className="mode-grid">
          {modes.map((m) => (
            <label key={m.id} className={`mode-option ${mode === m.id ? 'active' : ''}`}>
              <input type="radio" name="grammar-quiz-mode" checked={mode === m.id} onChange={() => setMode(m.id)} />
              <strong>{m.label}</strong>
              <span className="small muted">{m.desc}</span>
            </label>
          ))}
        </div>
      </fieldset>
      <button type="button" className="btn btn-primary btn-lg" onClick={() => start(mode, null)}>
        Bắt đầu
      </button>
      <p className="muted small">Đáp án nhiễu lấy từ các mẫu khác trong cùng phần, nên càng học nhiều bài càng dễ phân biệt.</p>
    </div>
  );
}
