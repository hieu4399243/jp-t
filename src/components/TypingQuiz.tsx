import { useEffect, useRef, useState } from 'react';
import type { Word } from '../data/types';
import { checkReading, type TypedResult } from '../lib/answer';
import { speak } from '../lib/speech';
import { ProgressBar } from './ProgressBar';
import { QuizResult } from './QuizResult';

interface Props {
  words: Word[];
  onComplete?: (correct: number, total: number) => void;
  onRestart: (wrongKeys: string[] | null) => void;
  /** Gọi sau mỗi câu trả lời */
  onAnswer?: (key: string, correct: boolean) => void;
}

const messages: Record<TypedResult, string> = {
  correct: 'Chính xác!',
  close: 'Gần đúng: chú ý trường âm (âm kéo dài).',
  wrong: 'Chưa đúng.',
};

/** Nhìn từ + nghĩa, gõ cách đọc bằng romaji (không dấu cách) hoặc bằng bộ gõ tiếng Nhật. */
export function TypingQuiz({ words, onComplete, onRestart, onAnswer }: Props) {
  const [index, setIndex] = useState(0);
  const [input, setInput] = useState('');
  const [result, setResult] = useState<TypedResult | null>(null);
  const [wrongKeys, setWrongKeys] = useState<string[]>([]);
  const [done, setDone] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);
  const nextRef = useRef<HTMLButtonElement>(null);

  const w = words[index];

  useEffect(() => {
    if (result === null) inputRef.current?.focus();
    else nextRef.current?.focus();
  }, [index, result]);

  function check(skip = false) {
    if (result !== null || !w) return;
    const r = skip ? 'wrong' : checkReading(input, w.kana, w.romaji);
    setResult(r);
    // "Gần đúng" vẫn tính là sai để người học chú ý trường âm.
    if (r !== 'correct') setWrongKeys((k) => [...k, w.id]);
    onAnswer?.(w.id, r === 'correct');
    speak(w.kana);
  }

  function next() {
    if (index + 1 >= words.length) {
      setDone(true);
      onComplete?.(words.length - wrongKeys.length, words.length);
    } else {
      setIndex(index + 1);
      setInput('');
      setResult(null);
    }
  }

  if (words.length === 0) return <p className="muted">Chưa có câu hỏi.</p>;

  if (done) {
    const wrong = words.filter((x) => wrongKeys.includes(x.id));
    return (
      <QuizResult
        correct={words.length - wrongKeys.length}
        total={words.length}
        mistakes={wrong.map((x) => ({ key: x.id, prompt: x.word, answer: `${x.kana} · ${x.romaji}`, explain: x.meaning, jp: true }))}
        onRestart={() => onRestart(null)}
        onRetryWrong={wrong.length ? () => onRestart(wrong.map((x) => x.id)) : undefined}
      />
    );
  }

  return (
    <div className="quiz">
      <div className="quiz-top">
        <span className="quiz-count">
          Câu {index + 1}/{words.length}
        </span>
        <ProgressBar value={index + (result ? 1 : 0)} max={words.length} label="Tiến độ bài làm" />
      </div>

      <div className="quiz-prompt">
        <div className="jp prompt-text">{w.word}</div>
        <div className="prompt-hint">{w.meaning}</div>
      </div>

      <form
        className="typing"
        onSubmit={(e) => {
          e.preventDefault();
          if (result === null) check();
          else next();
        }}
      >
        <input
          ref={inputRef}
          className="jp"
          value={input}
          onChange={(e) => setInput(e.target.value)}
          placeholder="Gõ cách đọc, ví dụ: taberu hoặc たべる"
          aria-label="Cách đọc"
          autoComplete="off"
          autoCapitalize="off"
          spellCheck={false}
          readOnly={result !== null}
          onKeyDown={(e) => {
            // Enter khi đang gõ bằng bộ gõ tiếng Nhật chỉ để chốt chữ, không nộp bài.
            if (e.key === 'Enter' && e.nativeEvent.isComposing) e.preventDefault();
          }}
        />
        {result === null ? (
          <>
            <button type="submit" className="btn btn-primary" disabled={!input.trim()}>
              Kiểm tra
            </button>
            <button type="button" className="btn btn-ghost" onClick={() => check(true)}>
              Bỏ qua
            </button>
          </>
        ) : null}
      </form>

      {result !== null && (
        <div className={`feedback ${result === 'correct' ? 'ok' : result === 'close' ? 'warn' : 'bad'}`} role="status">
          <div>
            <strong>{messages[result]}</strong> Đáp án:{' '}
            <span className="jp-mixed">
              {w.kana} · {w.romaji}
            </span>
          </div>
          <button ref={nextRef} type="button" className="btn btn-primary" onClick={next}>
            {index + 1 >= words.length ? 'Xem kết quả' : 'Câu tiếp'} <kbd>Enter</kbd>
          </button>
        </div>
      )}
    </div>
  );
}
