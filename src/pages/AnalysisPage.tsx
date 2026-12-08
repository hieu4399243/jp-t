import { Link } from '../components/Link';
import { RichText } from '../components/RichText';
import { SpeakButton } from '../components/SpeakButton';
import { VoiceNotice } from '../components/VoiceNotice';
import { analyses, findAnalysis } from '../data/analysis';
import type { Analysis, AnalysisBlock, AnalysisColumn } from '../data/types';
import { hubRoute } from '../lib/router';
import { NotFound } from './NotFound';

export function AnalysisPage({ id }: { id: string }) {
  const a = findAnalysis(id);
  if (!a) return <NotFound what="bài phân tích" />;
  const idx = analyses.indexOf(a);
  const prev = analyses[idx - 1];
  const next = analyses[idx + 1];

  return (
    <>
      <nav className="breadcrumb" aria-label="Vị trí">
        <Link to={hubRoute('tu-vung')}>Góc học tập</Link>
        <span aria-hidden="true">›</span>
        <Link to={hubRoute('phan-tich')}>Phân tích chuyên sâu</Link>
        <span aria-hidden="true">›</span>
        <span aria-current="page">Bài {a.no}</span>
      </nav>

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
          <Link to={{ page: 'analysis', id: prev.id }} className="card pager-link">
            <span className="muted small">← Bài trước</span>
            <strong className="jp-mixed">{prev.title}</strong>
          </Link>
        ) : (
          <span />
        )}
        {next ? (
          <Link to={{ page: 'analysis', id: next.id }} className="card pager-link right">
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
