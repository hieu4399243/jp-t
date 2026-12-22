import { useEffect, useState } from 'react';
import { charInfo, titleHanviet } from '../data/kanji-info';
import { isPartsCorrect, partsOf, useStrokes, type PartsQuestion, type PieceRef } from '../lib/strokes';
import { KanjiPiece, StrokeSvg } from './KanjiStrokes';
import { ProgressBar } from './ProgressBar';
import { QuizResult } from './QuizResult';

interface Props {
  questions: PartsQuestion[];
  onComplete?: (correct: number, total: number) => void;
  /** keys = null: làm bài mới; ngược lại: chỉ làm lại các câu sai. */
  onRestart: (keys: string[] | null) => void;
}

const letters = ['A', 'B', 'C', 'D'];

/** "亻 (NHÂN: người)" */
function pieceLabel(element: string, original?: string): string {
  const info = charInfo(element, original);
  return info ? `${element} (${info.hanviet}${info.meaning ? `: ${info.meaning}` : ''})` : element;
}

function explain(q: PartsQuestion): string {
  const p = partsOf(q.kanji.char);
  return `${q.kanji.char} = ${pieceLabel(p[0].e, p[0].o)} + ${pieceLabel(p[1].e, p[1].o)}`;
}

/** Bài ghép thành phần: đọc âm Hán Việt và nghĩa, chọn hai mảnh theo thứ tự trái rồi phải (hoặc trên rồi dưới). */
export function PartsQuiz({ questions, onComplete, onRestart }: Props) {
  const [index, setIndex] = useState(0);
  const [picked, setPicked] = useState<number[]>([]);
  const [checked, setChecked] = useState(false);
  const [wrongKeys, setWrongKeys] = useState<string[]>([]);
  const [done, setDone] = useState(false);

  const q = questions[index];
  const chosen: PieceRef[] = picked.map((i) => q.options[i]);
  const correct = checked && isPartsCorrect(q, chosen);
  const slots = q?.layout === 'tb' ? ['Trên', 'Dưới'] : ['Trái', 'Phải'];

  function pick(i: number) {
    if (checked || picked.length >= 2 || picked.includes(i)) return;
    setPicked([...picked, i]);
  }

  function check() {
    if (checked || picked.length < 2) return;
    setChecked(true);
    if (!isPartsCorrect(q, chosen)) setWrongKeys((w) => [...w, q.key]);
  }

  function next() {
    if (!checked) return;
    if (index + 1 >= questions.length) {
      setDone(true);
      onComplete?.(questions.length - wrongKeys.length, questions.length);
    } else {
      setIndex(index + 1);
      setPicked([]);
      setChecked(false);
    }
  }

  useEffect(() => {
    if (done || !q) return;
    function onKey(e: KeyboardEvent) {
      if (e.target instanceof HTMLInputElement || e.target instanceof HTMLTextAreaElement) return;
      // Nút đang được chọn tự xử lý Enter, trừ ô mảnh ghép (Enter ở đó là "Kiểm tra").
      if (e.target instanceof HTMLButtonElement && !e.target.classList.contains('parts-option') && (e.key === 'Enter' || e.key === ' ')) return;
      const n = ['1', '2', '3', '4'].indexOf(e.key) >= 0 ? Number(e.key) - 1 : letters.indexOf(e.key.toUpperCase());
      if (n >= 0 && n < q.options.length) {
        e.preventDefault();
        pick(n);
      } else if (e.key === 'Backspace' && !checked) setPicked((p) => p.slice(0, -1));
      else if (e.key === 'Enter') {
        e.preventDefault();
        if (checked) next();
        else check();
      }
    }
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  });

  if (questions.length === 0) return <p className="muted">Bộ này không có chữ nào ghép từ hai mảnh trái – phải hoặc trên – dưới.</p>;

  if (done) {
    const wrong = questions.filter((x) => wrongKeys.includes(x.key));
    return (
      <QuizResult
        correct={questions.length - wrongKeys.length}
        total={questions.length}
        mistakes={wrong.map((x) => ({
          key: x.key,
          prompt: `${titleHanviet(x.kanji.hanviet)}${x.kanji.meaning ? ` · ${x.kanji.meaning}` : ''}`,
          answer: x.kanji.char,
          explain: explain(x),
        }))}
        onRestart={() => onRestart(null)}
        onRetryWrong={wrong.length ? () => onRestart(wrong.map((x) => x.key)) : undefined}
      />
    );
  }

  return (
    <div className="quiz parts-quiz">
      <div className="quiz-top">
        <span className="quiz-count">
          Câu {index + 1}/{questions.length}
        </span>
        <ProgressBar value={index + (checked ? 1 : 0)} max={questions.length} label="Tiến độ bài làm" />
      </div>

      <p className="parts-instruction muted">
        Chọn hai mảnh theo thứ tự {slots[0].toLowerCase()} rồi {slots[1].toLowerCase()}.
      </p>
      <div className="prompt-text prompt-vi parts-prompt">
        {titleHanviet(q.kanji.hanviet)}
        {q.kanji.meaning && <span className="muted"> · {q.kanji.meaning}</span>}
      </div>

      <div className="parts-stage">
        <Composer q={q} chosen={chosen} checked={checked} />
        <div className="parts-slots">
          {slots.map((label, i) => (
            <span key={label} className={`parts-slot ${picked[i] !== undefined ? 'is-filled' : ''}`}>
              {label} · {picked[i] !== undefined ? letters[picked[i]] : '…'}
            </span>
          ))}
          {!checked && picked.length > 0 && (
            <button type="button" className="link-btn" onClick={() => setPicked([])}>
              Chọn lại
            </button>
          )}
        </div>
      </div>

      <div className="parts-options" role="group" aria-label="Các mảnh">
        {q.options.map((o, i) => {
          const slot = picked.indexOf(i);
          let state = slot >= 0 ? 'is-picked' : '';
          if (checked) state = q.answer.some((a) => a.char === o.char && a.part === o.part) ? 'is-correct' : slot >= 0 ? 'is-wrong' : 'is-dim';
          return (
            <button key={`${o.char}-${o.part}`} type="button" className={`parts-option ${state}`} onClick={() => pick(i)} disabled={checked}>
              <span className="parts-letter">{letters[i]}</span>
              <KanjiPiece char={o.char} part={o.part} fallback={o.element} />
              {slot >= 0 && <span className="parts-badge">{slots[slot]}</span>}
            </button>
          );
        })}
      </div>

      {checked ? (
        <div className={`feedback ${correct ? 'ok' : 'bad'}`} role="status">
          <div>
            <strong>{correct ? 'Chính xác!' : 'Chưa đúng.'}</strong> <span className="jp-mixed">{explain(q)}</span>
          </div>
          <button type="button" className="btn btn-primary" onClick={next} autoFocus>
            {index + 1 >= questions.length ? 'Xem kết quả' : 'Câu tiếp'} <kbd>Enter</kbd>
          </button>
        </div>
      ) : (
        <div className="parts-actions">
          <button type="button" className="btn btn-primary" onClick={check} disabled={picked.length < 2}>
            Kiểm tra <kbd>Enter</kbd>
          </button>
        </div>
      )}
    </div>
  );
}

/** Khung ghép: trước khi chấm thì hiện hai mảnh đã chọn vào hai ô; chấm xong thì hiện chữ đúng, tô màu hai mảnh. */
function Composer({ q, chosen, checked }: { q: PartsQuestion; chosen: PieceRef[]; checked: boolean }) {
  const data = useStrokes(checked ? q.kanji.char : undefined);
  if (checked) {
    return (
      <div className="kv-box parts-composer">
        {data ? <StrokeSvg data={data} colorParts label={q.kanji.char} /> : <span className="jp parts-answer-char">{q.kanji.char}</span>}
      </div>
    );
  }
  return (
    <div className={`kv-box parts-composer is-${q.layout}`}>
      {[0, 1].map((i) => (
        <div key={i} className="parts-cell">
          {chosen[i] && <KanjiPiece char={chosen[i].char} part={chosen[i].part} fallback={chosen[i].element} colored={false} />}
        </div>
      ))}
    </div>
  );
}
