import { useState } from 'react';
import { Breadcrumb } from '../components/Breadcrumb';
import { Link } from '../components/Link';
import { plainText, RichText } from '../components/RichText';
import { SpeakButton } from '../components/SpeakButton';
import { findReading } from '../data/level';
import type { Level, ReadingBlock, ReadingChapter, ReadingLine, ReadingPractice } from '../data/types';
import { recordScore, scoreKey, useProgress } from '../lib/progress';
import { NotFound } from './NotFound';

const FURIGANA_KEY = 'jpt-furigana';

/** Bật/tắt furigana trên bài đọc, nhớ lựa chọn cho lần sau. */
function useFurigana(): [boolean, (on: boolean) => void] {
  const [on, setOn] = useState(() => {
    try {
      return localStorage.getItem(FURIGANA_KEY) !== 'off';
    } catch {
      return true;
    }
  });
  const set = (next: boolean) => {
    setOn(next);
    try {
      localStorage.setItem(FURIGANA_KEY, next ? 'on' : 'off');
    } catch {
      // Trình duyệt chặn lưu trữ: chỉ đổi trong phiên này.
    }
  };
  return [on, set];
}

/** Số thứ tự chương: "c3" → "3". */
function chapterNo(c: ReadingChapter): string {
  return c.id.replace(/^c/, '');
}

export function ReadingPage({ level, id }: { level: Level; id: string }) {
  const chapter = findReading(level, id);
  const [furigana, setFurigana] = useFurigana();
  if (!chapter) return <NotFound what="bài đọc hiểu" />;
  const list = level.reading ?? [];
  const idx = list.indexOf(chapter);
  const prev = list[idx - 1];
  const next = list[idx + 1];
  const quizCount = chapter.practices.filter((p) => p.questions.length > 0).length;

  return (
    <>
      <Breadcrumb level={level} tab="doc-hieu">
        Chương {chapterNo(chapter)}
      </Breadcrumb>

      <header className="page-head">
        <span className="lesson-no big">{chapterNo(chapter)}</span>
        <div className="page-head-text">
          <h1>{chapter.subtitle || chapter.title}</h1>
          <p className="muted">
            {chapter.title} · {chapter.practices.length} bài luyện
            {quizCount > 0 && `, ${quizCount} bài có câu hỏi trắc nghiệm`}
          </p>
        </div>
      </header>

      <div className="toolbar reading-toolbar">
        <label className="check">
          <input type="checkbox" checked={furigana} onChange={(e) => setFurigana(e.target.checked)} /> Hiện furigana
        </label>
      </div>

      <p className="notice small">Sách không in đáp án: đáp án, giải thích và bản dịch gợi ý trong mục này do JP-T soạn, có thể còn sai sót.</p>

      <div className={furigana ? 'reading' : 'reading no-furigana'}>
        {chapter.theory.length > 0 && (
          <section className="card reading-theory" aria-labelledby="ly-thuyet">
            <h2 id="ly-thuyet">Lý thuyết</h2>
            <Theory blocks={chapter.theory} />
          </section>
        )}

        {chapter.practices.map((p) => (
          <Practice key={p.id} level={level} practice={p} />
        ))}
      </div>

      <nav className="pager" aria-label="Chuyển chương">
        {prev ? (
          <Link to={{ page: 'reading', level: level.id, id: prev.id }} className="card pager-link">
            <span className="muted small">← Chương trước</span>
            <strong>{prev.subtitle || prev.title}</strong>
          </Link>
        ) : (
          <span />
        )}
        {next ? (
          <Link to={{ page: 'reading', level: level.id, id: next.id }} className="card pager-link right">
            <span className="muted small">Chương tiếp →</span>
            <strong>{next.subtitle || next.title}</strong>
          </Link>
        ) : (
          <span />
        )}
      </nav>
    </>
  );
}

function Theory({ blocks }: { blocks: ReadingBlock[] }) {
  return (
    <>
      {blocks.map((b, i) => {
        switch (b.kind) {
          case 'heading':
            return (
              <h3 key={i} className="reading-heading">
                <RichText text={b.text} />
              </h3>
            );
          case 'point':
            return (
              <p key={i} className="reading-point jp-mixed">
                <RichText text={b.text} />
              </p>
            );
          case 'example':
            return (
              <p key={i} className="reading-example jp">
                <RichText text={b.text} />
              </p>
            );
          case 'table':
            return <ReadingTable key={i} rows={b.rows ?? []} />;
        }
      })}
    </>
  );
}

function ReadingTable({ rows }: { rows: string[][] }) {
  const [head, ...body] = rows;
  return (
    <div className="table-scroll">
      <table className="grammar-table reading-table">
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
          {body.map((r, i) => (
            <tr key={i}>
              {r.map((c, j) => (
                <td key={j} className="jp-mixed" data-label={head?.[j] ? plainText(head[j]) : undefined}>
                  <RichText text={c} />
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

function Passage({ body }: { body: ReadingLine[] }) {
  if (body.length === 0) return null;
  const text = body
    .filter((l) => l.kind !== 'note')
    .map((l) => plainText(l.text).replace(/［\s*[0-9０-９]+\s*］/g, '…'))
    .join('\n');
  return (
    <div className="passage jp">
      <div className="passage-speak">
        <SpeakButton text={text} size="sm" label="Nghe bài đọc" />
      </div>
      {body.map((l, i) => (
        <p key={i} className={`passage-${l.kind}`}>
          <RichText text={l.text} />
        </p>
      ))}
    </div>
  );
}

function Practice({ level, practice }: { level: Level; practice: ReadingPractice }) {
  const progress = useProgress();
  const best = progress.best[scoreKey(level.id, 'dh', practice.id)];
  const [picked, setPicked] = useState<Record<number, number>>({});
  const [checked, setChecked] = useState(false);
  const [guide, setGuide] = useState(false);
  const qs = practice.questions;
  const correct = qs.filter((q, i) => picked[i] === q.answer).length;
  const answered = Object.keys(picked).length;

  const check = () => {
    setChecked(true);
    recordScore(scoreKey(level.id, 'dh', practice.id), (correct / qs.length) * 100);
  };
  const retry = () => {
    setPicked({});
    setChecked(false);
  };

  return (
    <section className="card reading-practice" id={practice.id} aria-labelledby={`${practice.id}-title`}>
      <div className="practice-head">
        <h2 id={`${practice.id}-title`} className="jp">
          {practice.label}
        </h2>
        {best !== undefined && <span className={`tag ${best === 100 ? 'tag-ok' : ''}`}>{best}%</span>}
      </div>
      {practice.instruction && (
        <p className="reading-instruction jp-mixed">
          <RichText text={practice.instruction} />
        </p>
      )}

      <Passage body={practice.body} />

      {qs.length > 0 && (
        <ol className="reading-questions">
          {qs.map((q, i) => (
            <li key={i} className="reading-question">
              <fieldset>
                <legend className="jp">
                  <span className="q-label">{q.label}</span>{' '}
                  {q.text ? <RichText text={q.text} /> : <span className="muted small">Chọn từ điền vào chỗ trống</span>}
                </legend>
                <div className="reading-options">
                  {q.options.map((o, j) => {
                    const state = !checked ? '' : j === q.answer ? 'right' : picked[i] === j ? 'wrong' : '';
                    return (
                      <label key={j} className={`reading-option jp ${state}`}>
                        <input
                          type="radio"
                          name={`${practice.id}-q${i}`}
                          checked={picked[i] === j}
                          disabled={checked}
                          onChange={() => setPicked((p) => ({ ...p, [i]: j }))}
                        />
                        <span className="opt-mark">{'①②③④⑤'[j]}</span> <RichText text={o} />
                      </label>
                    );
                  })}
                </div>
                {checked && (
                  <p className={`reading-explain small ${picked[i] === q.answer ? 'ok' : 'bad'}`}>
                    <strong>{picked[i] === q.answer ? 'Đúng.' : `Đáp án: ${'①②③④⑤'[q.answer]}.`}</strong> <RichText text={q.explain} />
                  </p>
                )}
              </fieldset>
            </li>
          ))}
        </ol>
      )}

      <div className="reading-actions">
        {qs.length > 0 &&
          (checked ? (
            <>
              <span className={`tag ${correct === qs.length ? 'tag-ok' : ''}`}>
                Đúng {correct}/{qs.length}
              </span>
              <button type="button" className="btn" onClick={retry}>
                Làm lại
              </button>
            </>
          ) : (
            <button type="button" className="btn btn-primary" onClick={check} disabled={answered === 0}>
              Kiểm tra{answered < qs.length && answered > 0 ? ` (${answered}/${qs.length} câu)` : ''}
            </button>
          ))}
        {practice.guide.length > 0 && (
          <button type="button" className="link-btn" onClick={() => setGuide((g) => !g)} aria-expanded={guide}>
            {guide ? 'Ẩn gợi ý' : qs.length > 0 ? 'Xem bản dịch gợi ý' : 'Xem gợi ý đáp án'}
          </button>
        )}
      </div>

      {guide && (
        <div className="reading-guide">
          {practice.guide.map((g, i) => (
            <p key={i} className="jp-mixed">
              <RichText text={g} />
            </p>
          ))}
        </div>
      )}
    </section>
  );
}
