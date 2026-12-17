import { useEffect, useState, type ReactNode } from 'react';
import type { ChoiceQuestion } from '../lib/quiz';
import { speak } from '../lib/speech';
import { ProgressBar } from './ProgressBar';
import { QuizResult } from './QuizResult';
import { RichText } from './RichText';
import { SpeakButton } from './SpeakButton';

interface Props {
  questions: ChoiceQuestion[];
  /** Gọi một lần khi làm xong, dùng để lưu điểm. */
  onComplete?: (correct: number, total: number) => void;
  /** wrongKeys = null: làm bài mới; ngược lại: chỉ làm lại các câu sai. */
  onRestart: (wrongKeys: string[] | null) => void;
  /** Gọi sau mỗi câu trả lời */
  onAnswer?: (key: string, correct: boolean) => void;
  /** Nút chính thêm vào màn kết quả. */
  resultAction?: ReactNode;
}

const optionKeys = ['1', '2', '3', '4'];

export function ChoiceQuiz({ questions, onComplete, onRestart, onAnswer, resultAction }: Props) {
  const [index, setIndex] = useState(0);
  const [picked, setPicked] = useState<number | null>(null);
  const [wrongKeys, setWrongKeys] = useState<string[]>([]);
  const [done, setDone] = useState(false);

  const q = questions[index];
  const answered = picked !== null;

  // Câu hỏi nghe: tự phát âm khi chuyển câu.
  useEffect(() => {
    if (q?.listening && q.speakText) speak(q.speakText);
  }, [q]);

  function choose(i: number) {
    if (answered || !q) return;
    setPicked(i);
    if (i !== q.answer) setWrongKeys((w) => [...w, q.key]);
    onAnswer?.(q.key, i === q.answer);
    if (q.speakText && !q.listening) speak(q.speakText);
  }

  function next() {
    if (!answered) return;
    if (index + 1 >= questions.length) {
      setDone(true);
      onComplete?.(questions.length - wrongKeys.length, questions.length);
    } else {
      setIndex(index + 1);
      setPicked(null);
    }
  }

  useEffect(() => {
    if (done) return;
    function onKey(e: KeyboardEvent) {
      if (e.target instanceof HTMLInputElement || e.target instanceof HTMLTextAreaElement) return;
      // Nút đang focus tự xử lý Enter/Space (tránh chạy "câu tiếp" hai lần).
      if (e.target instanceof HTMLButtonElement && (e.key === 'Enter' || e.key === ' ')) return;
      const n = optionKeys.indexOf(e.key);
      if (n >= 0 && q && n < q.options.length) {
        e.preventDefault();
        choose(n);
      } else if (e.key === 'Enter' || e.key === 'ArrowRight') {
        if (answered) {
          e.preventDefault();
          next();
        }
      }
    }
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  });

  if (questions.length === 0) return <p className="muted">Chưa có câu hỏi.</p>;

  if (done) {
    const wrong = questions.filter((x) => wrongKeys.includes(x.key));
    return (
      <QuizResult
        correct={questions.length - wrongKeys.length}
        total={questions.length}
        mistakes={wrong.map((x) => ({
          key: x.key,
          prompt: x.prompt,
          answer: x.options[x.answer],
          explain: x.explain,
          jp: x.promptJp,
        }))}
        onRestart={() => onRestart(null)}
        onRetryWrong={wrong.length ? () => onRestart(wrong.map((x) => x.key)) : undefined}
        action={resultAction}
      />
    );
  }

  const isCorrect = answered && picked === q.answer;

  return (
    <div className="quiz">
      <div className="quiz-top">
        <span className="quiz-count">
          Câu {index + 1}/{questions.length}
        </span>
        <ProgressBar value={index + (answered ? 1 : 0)} max={questions.length} label="Tiến độ bài làm" />
      </div>

      <div className="quiz-prompt">
        {q.listening && !answered ? (
          <div className="listen-prompt">
            <SpeakButton text={q.speakText ?? ''} size="lg" label="Nghe lại" />
            <span className="muted">Nghe và chọn nghĩa đúng</span>
          </div>
        ) : (
          <>
            <div className={`${q.promptJp ? 'jp prompt-text' : 'prompt-text prompt-vi'} ${q.promptLong ? 'prompt-long' : ''}`}>
              <RichText text={q.prompt} />
            </div>
            {q.hint && <div className="jp prompt-hint">{q.hint}</div>}
            {q.speakText && !q.listening && <SpeakButton text={q.speakText} />}
          </>
        )}
      </div>

      <div className="options" role="group" aria-label="Các đáp án">
        {q.options.map((opt, i) => {
          let state = '';
          if (answered) {
            if (i === q.answer) state = 'is-correct';
            else if (i === picked) state = 'is-wrong';
            else state = 'is-dim';
          }
          return (
            <button key={i} type="button" className={`option ${state} ${q.optionsJp ? 'jp' : ''}`} onClick={() => choose(i)} disabled={answered}>
              <kbd>{i + 1}</kbd>
              <span>
                <RichText text={opt} />
              </span>
            </button>
          );
        })}
      </div>

      {answered && (
        <div className={`feedback ${isCorrect ? 'ok' : 'bad'}`} role="status">
          <div>
            <strong>{isCorrect ? 'Chính xác!' : 'Chưa đúng.'}</strong>{' '}
            {q.explain && (
              <span className="jp-mixed">
                <RichText text={q.explain} />
              </span>
            )}
          </div>
          <button type="button" className="btn btn-primary" onClick={next} autoFocus>
            {index + 1 >= questions.length ? 'Xem kết quả' : 'Câu tiếp'} <kbd>Enter</kbd>
          </button>
        </div>
      )}
    </div>
  );
}
