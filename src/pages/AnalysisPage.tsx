import { Breadcrumb } from '../components/Breadcrumb';
import { Link } from '../components/Link';
import { RichText } from '../components/RichText';
import { SpeakButton } from '../components/SpeakButton';
import { VoiceNotice } from '../components/VoiceNotice';
import { findAnalysis } from '../data/level';
import type { Analysis, AnalysisBlock, AnalysisColumn, Level } from '../data/types';
import { NotFound } from './NotFound';

export function AnalysisPage({ level, id }: { level: Level; id: string }) {
  const a = findAnalysis(level, id);
  if (!a) return <NotFound what="bài phân tích" />;
  const idx = level.analyses.indexOf(a);
  const prev = level.analyses[idx - 1];
  const next = level.analyses[idx + 1];

  return (
    <>
      <Breadcrumb level={level} tab="phan-tich">
        Bài {a.no}
      </Breadcrumb>

      <header className="page-head">
        <span className="lesson-no big">{a.no}</span>
        <div className="page-head-text">
          <h1 className="jp-mixed">{a.title}</h1>
          <p className="muted">Đọc kỹ phần phân tích, gạch chân ý quan trọng rồi thử tự giải thích lại bằng lời của mình.</p>
        </div>
      </header>

      <VoiceNotice />

      <Comparison analysis={a} />

      <nav className="pager" aria-label="Chuyển bài">
        {prev ? (
          <Link to={{ page: 'analysis', level: level.id, id: prev.id }} className="card pager-link">
            <span className="muted small">← Bài trước</span>
            <strong className="jp-mixed">{prev.title}</strong>
          </Link>
        ) : (
          <span />
        )}
        {next ? (
          <Link to={{ page: 'analysis', level: level.id, id: next.id }} className="card pager-link right">
            <span className="muted small">Bài tiếp →</span>
            <strong className="jp-mixed">{next.title}</strong>
          </Link>
        ) : (
          <span />
        )}
      </nav>
    </>
  );
}

function ColumnHead({ col }: { col: AnalysisColumn }) {
  return (
    <>
      <span className="jp cmp-title">{col.title}</span>
      {col.subtitle && <span className="cmp-sub">({col.subtitle})</span>}
    </>
  );
}

/** Bảng so sánh hai cột như trong sách; trên điện thoại hai cột xếp chồng, mỗi ô có nhãn cột. */
function Comparison({ analysis }: { analysis: Analysis }) {
  const [l, r] = analysis.columns;
  return (
    <div className="cmp" role="table" aria-label={analysis.title}>
      <div className="cmp-row cmp-header" role="row">
        <div className="cmp-cell" role="columnheader">
          <ColumnHead col={l} />
        </div>
        <div className="cmp-cell" role="columnheader">
          <ColumnHead col={r} />
        </div>
      </div>
      {analysis.rows.map((row, i) => (
        <div key={i} className="cmp-row" role="row">
          {row.shared && (
            <div className="cmp-cell cmp-shared" role="cell">
              <Blocks blocks={row.shared} />
            </div>
          )}
          {(row.left.length > 0 || row.right.length > 0) && (
            <>
              <div className="cmp-cell" role="cell">
                <span className="cmp-label jp" aria-hidden="true">
                  {l.title}
                </span>
                <Blocks blocks={row.left} />
              </div>
              <div className="cmp-cell" role="cell">
                <span className="cmp-label jp" aria-hidden="true">
                  {r.title}
                </span>
                <Blocks blocks={row.right} />
              </div>
            </>
          )}
        </div>
      ))}
    </div>
  );
}

const markClass: Record<string, string> = { '○': 'mark-ok', '×': 'mark-bad' };

function Blocks({ blocks }: { blocks: AnalysisBlock[] }) {
  return (
    <>
      {blocks.map((b, i) =>
        b.kind === 'text' ? (
          <p key={i} className="cmp-text jp-mixed">
            <RichText text={b.text} />
          </p>
        ) : (
          <div key={i} className={`cmp-ex ${b.mark ? (markClass[b.mark] ?? '') : ''}`}>
            <div className="jp">
              {b.mark && <span className="cmp-mark">{b.mark}</span>}
              <span>{b.text}</span>
              {b.mark !== '×' && <SpeakButton text={b.text.replace(/^[AB]：/, '')} size="sm" label="Nghe câu ví dụ" />}
            </div>
            {b.vi && <div className="cmp-vi">{b.vi}</div>}
            {b.note && <div className="cmp-note small muted">({b.note})</div>}
          </div>
        ),
      )}
    </>
  );
}
