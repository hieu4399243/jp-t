import { useState } from 'react';
import { ChoiceQuiz } from '../components/ChoiceQuiz';
import { Link } from '../components/Link';
import { RichText } from '../components/RichText';
import { SpeakButton } from '../components/SpeakButton';
import { VoiceNotice } from '../components/VoiceNotice';
import { findSection, grammarParts, grammarSections, sectionsOf } from '../data/grammar';
import type { Example, GrammarSection, Table } from '../data/types';
import { recordScore, useProgress } from '../lib/progress';
import { buildGrammarQuestions, grammarModesFor, type ChoiceQuestion, type GrammarQuizMode } from '../lib/quiz';
import { hubRoute } from '../lib/router';
import { NotFound } from './NotFound';

export function GrammarPage({ id }: { id: string }) {
  const section = findSection(id);
  if (!section) return <NotFound what="bài ngữ pháp" />;
  // key: đổi bài thì làm mới trạng thái bài tập.
  return <Section key={section.id} section={section} />;
}

function Section({ section }: { section: GrammarSection }) {
  const progress = useProgress();
  const best = progress.best[`np:${section.id}`];
  const part = grammarParts.find((p) => p.id === section.part);
  const idx = grammarSections.indexOf(section);
  const prev = grammarSections[idx - 1];
  const next = grammarSections[idx + 1];
  const hasExamples = section.patterns.some((p) => p.examples.length > 0);

  return (
    <>
      <nav className="breadcrumb" aria-label="Vị trí">
        <Link to={hubRoute('tu-vung')}>Góc học tập</Link>
        <span aria-hidden="true">›</span>
        <Link to={hubRoute('ngu-phap')}>Ngữ pháp</Link>
        <span aria-hidden="true">›</span>
        <span aria-current="page">{section.title}</span>
      </nav>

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
        <ol className="patterns">
          {section.patterns.map((p) => (
            <li key={p.no} className="card pattern-card" id={`mau-${p.no}`}>
              <div className="pattern-head">
                <span className="pattern-no">{section.part === 'tro-tu' ? p.no : `Mẫu ${p.no}`}</span>
                <div className="jp pattern">
                  <RichText text={p.pattern} />
                </div>
              </div>
              <div className="pattern-meaning">
                → <RichText text={p.meaning} />
              </div>
              {p.note && (
                <p className="pattern-note small jp-mixed">
                  <RichText text={p.note} />
                </p>
              )}
              {p.examples.length > 0 && <Examples examples={p.examples} />}
            </li>
          ))}
        </ol>
      )}

      {hasExamples && (
        <section className="card">
          <h2>Luyện tập</h2>
          <GrammarQuiz section={section} />
        </section>
      )}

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

export function GrammarTable({ table }: { table: Table }) {
  const [head, ...rows] = table.rows;
  return (
    <section className="card table-card">
      <h2>{table.title}</h2>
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

function Examples({ examples }: { examples: Example[] }) {
  return (
    <ul className="examples">
      {examples.map((e, i) => (
        <li key={i}>
          <div className="jp ex-jp">
            {e.label && <span className="ex-label">{e.label}</span>}
            <span>{e.jp}</span> <SpeakButton text={e.jp} size="sm" label="Nghe câu ví dụ" />
          </div>
          {e.vi && <div className="muted">{e.vi}</div>}
        </li>
      ))}
    </ul>
  );
}

function GrammarQuiz({ section }: { section: GrammarSection }) {
  const modes = grammarModesFor(section);
  const [mode, setMode] = useState<GrammarQuizMode>(modes[0].id);
  const [run, setRun] = useState<{ id: number; mode: GrammarQuizMode; full: boolean; questions: ChoiceQuestion[] } | null>(null);
  const partSections = sectionsOf(section.part);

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
          onComplete={(c, n) => run.full && recordScore(`np:${section.id}`, (c / n) * 100)}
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
