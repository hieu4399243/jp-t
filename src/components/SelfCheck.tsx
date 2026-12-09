import { useState, type FormEvent } from 'react';
import { checkMeaning, type TypedResult } from '../lib/answer';

/**
 * Chế độ tự kiểm tra: ẩn nghĩa, người học gõ nghĩa tiếng Việt rồi chấm; mở nghĩa xong có thể ẩn lại để gõ lại.
 * Dùng ở danh sách từ và trang ngữ pháp.
 */

/** Nghĩa người học tự gõ và kết quả chấm. */
export interface Answer {
  text: string;
  result: TypedResult;
}

const resultLabel: Record<TypedResult, string> = { correct: '✓ Đúng', close: '≈ Gần đúng', wrong: '✗ Chưa đúng' };

/** Chuyển con trỏ sang ô tự điền kế tiếp trên trang (bỏ qua mục đã mở nghĩa). */
function focusNext(form: HTMLFormElement) {
  const inputs = [...document.querySelectorAll<HTMLInputElement>('.meaning-check input')];
  inputs.find((i) => !form.contains(i) && form.compareDocumentPosition(i) & Node.DOCUMENT_POSITION_FOLLOWING)?.focus();
}

export function useSelfCheck() {
  const [on, setOn] = useState(false);
  const [revealed, setRevealed] = useState<Record<string, boolean>>({});
  const [answers, setAnswers] = useState<Record<string, Answer>>({});
  const answered = Object.values(answers);

  return {
    on,
    /** Bật, tắt chế độ: làm lại từ đầu. */
    toggle(next: boolean) {
      setOn(next);
      setRevealed({});
      setAnswers({});
    },
    /** Mục này đang ẩn nghĩa (hiện ô tự điền). */
    hidden: (id: string) => on && !revealed[id],
    answer: (id: string): Answer | undefined => (on ? answers[id] : undefined),
    reveal: (id: string) => setRevealed((r) => ({ ...r, [id]: true })),
    /** Ẩn lại nghĩa để gõ lại; xoá kết quả chấm của mục đó. */
    hide(id: string) {
      setRevealed((r) => ({ ...r, [id]: false }));
      setAnswers(({ [id]: _, ...rest }) => rest);
    },
    /** Chấm nghĩa vừa gõ, mở nghĩa, chuyển sang ô kế tiếp. Trả về kết quả, hoặc null nếu để trống (chỉ mở nghĩa). */
    check(e: FormEvent<HTMLFormElement>, id: string, meaning: string): TypedResult | null {
      e.preventDefault();
      const text = new FormData(e.currentTarget).get('nghia')?.toString().trim() ?? '';
      const result = text ? checkMeaning(text, meaning) : null;
      if (text && result) setAnswers((a) => ({ ...a, [id]: { text, result } }));
      setRevealed((r) => ({ ...r, [id]: true }));
      focusNext(e.currentTarget);
      return result;
    },
    correct: answered.filter((a) => a.result === 'correct').length,
    total: answered.length,
  };
}

export type SelfCheck = ReturnType<typeof useSelfCheck>;

/** Ô bật chế độ trên thanh công cụ, kèm điểm. */
export function SelfCheckToggle({ sc }: { sc: SelfCheck }) {
  return (
    <>
      <label className="check">
        <input type="checkbox" checked={sc.on} onChange={(e) => sc.toggle(e.target.checked)} /> Ẩn nghĩa, tự điền để kiểm tra
      </label>
      {sc.on && sc.total > 0 && (
        <span className="tag" role="status">
          Đúng {sc.correct}/{sc.total}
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

/** Dòng trên phần nghĩa vừa mở: kết quả chấm (nếu có) và nút ẩn lại. */
export function RevealBar({ answer, onHide, correctNote }: { answer?: Answer; onHide: () => void; correctNote?: string }) {
  return (
    <div className="reveal-bar">
      {answer && (
        <div className={`answer-result ${answer.result}`}>
          {resultLabel[answer.result]}
          {answer.result !== 'correct' ? (
            <span className="answer-typed">Bạn gõ: “{answer.text}”</span>
          ) : (
            correctNote && <span className="answer-typed">{correctNote}</span>
          )}
        </div>
      )}
      <button type="button" className="link-btn hide-again" onClick={onHide}>
        Ẩn nghĩa
      </button>
    </div>
  );
}
