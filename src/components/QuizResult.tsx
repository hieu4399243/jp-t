import type { ReactNode } from 'react';
import { RichText } from './RichText';

interface Mistake {
  key: string;
  prompt: string;
  answer: string;
  explain?: string;
  jp?: boolean;
}

interface Props {
  correct: number;
  total: number;
  mistakes: Mistake[];
  onRestart: () => void;
  onRetryWrong?: () => void;
  /** Nút chính thêm vào đầu hàng nút (ví dụ "Vào học ngày 5"); có nút này thì các nút khác thành nút phụ. */
  action?: ReactNode;
}

function verdict(pct: number): string {
  if (pct === 100) return 'Xuất sắc! Bạn trả lời đúng tất cả.';
  if (pct >= 80) return 'Rất tốt! Chỉ còn vài câu cần ôn lại.';
  if (pct >= 50) return 'Khá ổn. Ôn lại các câu sai rồi thử lần nữa nhé.';
  return 'Cần luyện thêm. Hãy xem lại phần lý thuyết hoặc flashcard trước.';
}

export function QuizResult({ correct, total, mistakes, onRestart, onRetryWrong, action }: Props) {
  const pct = total === 0 ? 0 : Math.round((correct / total) * 100);
  return (
    <div className="result">
      <div className={`score-ring ${pct >= 80 ? 'good' : pct >= 50 ? 'mid' : 'low'}`} style={{ ['--pct' as string]: pct }}>
        <span>{pct}%</span>
      </div>
      <h3>
        Đúng {correct}/{total} câu
      </h3>
      <p className="muted">{verdict(pct)}</p>

      <div className="result-actions">
        {action}
        {onRetryWrong && (
          <button type="button" className={action ? 'btn' : 'btn btn-primary'} onClick={onRetryWrong}>
            Ôn lại {mistakes.length} câu sai
          </button>
        )}
        <button type="button" className={onRetryWrong || action ? 'btn' : 'btn btn-primary'} onClick={onRestart}>
          Làm bài mới
        </button>
      </div>

      {mistakes.length > 0 && (
        <div className="mistakes">
          <h4>Các câu trả lời sai</h4>
          <ul>
            {mistakes.map((m) => (
              <li key={m.key}>
                <span className={m.jp ? 'jp' : ''}>
                  <RichText text={m.prompt} />
                </span>
                <span className="arrow">→</span>
                <strong className="jp-mixed">
                  <RichText text={m.answer} />
                </strong>
                {m.explain && (
                  <div className="muted small jp-mixed">
                    <RichText text={m.explain} />
                  </div>
                )}
              </li>
            ))}
          </ul>
        </div>
      )}
    </div>
  );
}
