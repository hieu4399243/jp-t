import { useEffect, useState, type FormEvent } from 'react';
import { checkMeaning, type TypedResult } from '../lib/answer';

/**
 * Chế độ tự kiểm tra: ẩn nghĩa, người học gõ nghĩa tiếng Việt rồi chấm; mở nghĩa xong có thể ẩn lại để gõ lại.
 * Dùng ở danh sách từ và trang ngữ pháp.
 * Kết quả đang làm được giữ trong phiên của tab (sessionStorage): tắt chế độ, đổi tab, tải lại trang
 * đều không mất; chỉ nút "Làm lại" mới xoá.
 */

/** Một ô trong bài tự điền nhiều ô (chữ Hán: Hán Việt, On, Kun). */
export interface AnswerPart {
  label: string;
  /** Trống: người học bỏ qua ô này */
  text: string;
  result: TypedResult;
  /** Ghi chú thêm, ví dụ "đúng 2/4 âm" */
  note?: string;
}

/** Nghĩa người học tự gõ và kết quả chấm. */
export interface Answer {
  text: string;
  result: TypedResult;
  /** Bài nhiều ô: kết quả từng ô */
  parts?: AnswerPart[];
}

interface State {
  on: boolean;
  revealed: Record<string, boolean>;
  answers: Record<string, Answer>;
}

const blank: State = { on: false, revealed: {}, answers: {} };
const STORAGE_PREFIX = 'jpt-tu-dien:';

function load(key: string | undefined): State {
  if (!key) return blank;
  try {
    const raw = sessionStorage.getItem(STORAGE_PREFIX + key);
    const data = raw ? (JSON.parse(raw) as Partial<State>) : null;
    if (!data || typeof data !== 'object') return blank;
    return { on: data.on === true, revealed: { ...data.revealed }, answers: { ...data.answers } };
  } catch {
    return blank;
  }
}

function save(key: string | undefined, state: State) {
  if (!key) return;
  try {
    const empty = !state.on && Object.keys(state.revealed).length === 0 && Object.keys(state.answers).length === 0;
    if (empty) sessionStorage.removeItem(STORAGE_PREFIX + key);
    else sessionStorage.setItem(STORAGE_PREFIX + key, JSON.stringify(state));
  } catch {
    // Chế độ riêng tư hoặc bộ nhớ đầy: vẫn giữ trong lúc trang còn mở.
  }
}

const resultLabel: Record<TypedResult, string> = { correct: '✓ Đúng', close: '≈ Gần đúng', wrong: '✗ Chưa đúng' };

/** Chuyển con trỏ sang ô tự điền kế tiếp trên trang (bỏ qua mục đã mở nghĩa). */
function focusNext(form: HTMLFormElement) {
  const inputs = [...document.querySelectorAll<HTMLInputElement>('.meaning-check input')];
  inputs.find((i) => !form.contains(i) && form.compareDocumentPosition(i) & Node.DOCUMENT_POSITION_FOLLOWING)?.focus();
}

/**
 * storageKey: tên phiên (ví dụ "n5-tv-danh-tu"); bỏ trống thì không lưu lại.
 * always: luôn bật chế độ (trang chỉ để tự điền, không có ô bật tắt).
 */
export function useSelfCheck(storageKey?: string, always = false) {
  const [stored, setStored] = useState(() => ({ key: storageKey, state: load(storageKey) }));
  // Cùng một danh sách nhưng đổi sang bộ khác: đọc phiên của bộ mới.
  let current = stored;
  if (stored.key !== storageKey) {
    current = { key: storageKey, state: load(storageKey) };
    setStored(current);
  }
  const { revealed, answers } = current.state;
  const on = always || current.state.on;

  useEffect(() => save(stored.key, stored.state), [stored]);

  function change(f: (s: State) => Partial<State>) {
    setStored((cur) => ({ key: cur.key, state: { ...cur.state, ...f(cur.state) } }));
  }

  /** Chấm bài vừa gõ bằng `grade`, mở đáp án, chuyển sang ô kế tiếp. Trả về kết quả, hoặc null nếu để trống (chỉ mở đáp án). */
  function submit(e: FormEvent<HTMLFormElement>, id: string, grade: (data: FormData) => Answer | null): Answer | null {
    e.preventDefault();
    const answer = grade(new FormData(e.currentTarget));
    change((s) => ({ revealed: { ...s.revealed, [id]: true }, answers: answer ? { ...s.answers, [id]: answer } : s.answers }));
    focusNext(e.currentTarget);
    return answer;
  }

  const answered = Object.values(answers);

  return {
    on,
    /** Bật, tắt chế độ. Tắt chỉ hiện lại nghĩa, kết quả vẫn giữ để bật lại làm tiếp. */
    toggle(next: boolean) {
      change(() => ({ on: next }));
    },
    /** Xoá hết kết quả, ẩn lại mọi nghĩa để làm lại từ đầu. */
    reset() {
      change(() => ({ revealed: {}, answers: {} }));
    },
    /** Đã làm hoặc đã mở nghĩa ít nhất một mục. */
    started: answered.length > 0 || Object.values(revealed).some(Boolean),
    /** Mục này đang ẩn nghĩa (hiện ô tự điền). */
    hidden: (id: string) => on && !revealed[id],
    answer: (id: string): Answer | undefined => (on ? answers[id] : undefined),
    reveal: (id: string) => change((s) => ({ revealed: { ...s.revealed, [id]: true } })),
    /** Ẩn lại nghĩa để gõ lại; xoá kết quả chấm của mục đó. */
    hide(id: string) {
      change((s) => {
        const { [id]: _, ...rest } = s.answers;
        return { revealed: { ...s.revealed, [id]: false }, answers: rest };
      });
    },
    submit,
    /** Chấm nghĩa vừa gõ (ô "nghia"). Trả về kết quả, hoặc null nếu để trống (chỉ mở nghĩa). */
    check(e: FormEvent<HTMLFormElement>, id: string, meaning: string): TypedResult | null {
      const answer = submit(e, id, (data) => {
        const text = data.get('nghia')?.toString().trim() ?? '';
        return text ? { text, result: checkMeaning(text, meaning) } : null;
      });
      return answer?.result ?? null;
    },
    correct: answered.filter((a) => a.result === 'correct').length,
    total: answered.length,
  };
}

export type SelfCheck = ReturnType<typeof useSelfCheck>;

/** Ô bật chế độ trên thanh công cụ, kèm điểm và nút làm lại. */
/** hideSwitch: chế độ luôn bật, chỉ hiện điểm và nút làm lại. */
export function SelfCheckToggle({
  sc,
  label = 'Ẩn nghĩa, tự điền để kiểm tra',
  hideSwitch,
}: {
  sc: SelfCheck;
  label?: string;
  hideSwitch?: boolean;
}) {
  function restart() {
    if (sc.total === 0 || window.confirm(`Xoá kết quả tự điền (đúng ${sc.correct}/${sc.total}) và làm lại từ đầu?`)) sc.reset();
  }
  return (
    <>
      {!hideSwitch && (
        <label className="check">
          <input type="checkbox" checked={sc.on} onChange={(e) => sc.toggle(e.target.checked)} /> {label}
        </label>
      )}
      {sc.on && sc.total > 0 && (
        <span className="tag" role="status">
          Đúng {sc.correct}/{sc.total}
        </span>
      )}
      {sc.on && sc.started && (
        <button type="button" className="link-btn" onClick={restart}>
          Làm lại
        </button>
      )}
      {!sc.on && sc.total > 0 && (
        <span className="small muted">
          Đã làm {sc.total} mục (đúng {sc.correct}), bật lại để làm tiếp
        </span>
      )}
    </>
  );
}

/** Ô gõ nghĩa thay cho phần nghĩa đang ẩn. */
export function CheckForm({ label, onSubmit, onReveal }: { label: string; onSubmit: (e: FormEvent<HTMLFormElement>) => void; onReveal: () => void }) {
  return (
    <form className="meaning-check" onSubmit={onSubmit}>
      <div className="check-field">
        <input name="nghia" placeholder="Nhập nghĩa tiếng Việt…" autoComplete="off" aria-label={label} />
        <button type="submit" className="check-submit">
          Kiểm tra
        </button>
      </div>
      <button type="button" className="link-btn check-reveal" onClick={onReveal}>
        Xem nghĩa
      </button>
    </form>
  );
}

const resultMark: Record<TypedResult, string> = { correct: '✓', close: '≈', wrong: '✗' };

/** Dòng trên phần nghĩa vừa mở: kết quả chấm (nếu có) và nút ẩn lại. notes: ghi chú thêm theo kết quả, ví dụ "→ Đã thuộc". */
export function RevealBar({
  answer,
  onHide,
  notes,
  hideLabel = 'Ẩn nghĩa',
}: {
  answer?: Answer;
  onHide: () => void;
  notes?: Partial<Record<TypedResult, string>>;
  hideLabel?: string;
}) {
  const note = answer && notes?.[answer.result];
  return (
    <div className="reveal-bar">
      {answer?.parts ? (
        <div className="answer-parts">
          {answer.parts.map((p) => (
            <span key={p.label} className={`answer-result ${p.text ? p.result : 'skipped'}`}>
              {p.label} {p.text ? resultMark[p.result] : '—'}
              {!p.text ? (
                <span className="answer-typed">bỏ trống</span>
              ) : (
                p.result !== 'correct' && <span className="answer-typed">Bạn gõ: “{p.text}”</span>
              )}
              {p.note && <span className="answer-typed">{p.note}</span>}
            </span>
          ))}
          {note && <span className={`answer-result ${answer.result}`}>{note}</span>}
        </div>
      ) : (
        answer && (
          <div className={`answer-result ${answer.result}`}>
            {resultLabel[answer.result]}
            {answer.result !== 'correct' && <span className="answer-typed">Bạn gõ: “{answer.text}”</span>}
            {note && <span className="answer-typed">{note}</span>}
          </div>
        )
      )}
      <button type="button" className="link-btn hide-again" onClick={onHide} title="Ẩn đáp án của mục này để gõ lại">
        {hideLabel}
      </button>
    </div>
  );
}
