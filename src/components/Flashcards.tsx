import { useEffect, useMemo, useState, type ReactNode } from 'react';
import type { Word } from '../data/types';
import { saveWordNote } from '../lib/notebook';
import { setKnown, useProgress } from '../lib/progress';
import { shuffle } from '../lib/random';
import { speak } from '../lib/speech';
import { ProgressBar } from './ProgressBar';

/** Một thẻ: mặt trước tiếng Nhật, đáp án (cách đọc, nghĩa…) hiện ra bên dưới khi bấm vào thẻ. */
export interface FlashCard {
  /** Mã dùng để lưu "đã nhớ" */
  id: string;
  /** Văn bản tự phát âm khi sang thẻ */
  speak?: string;
  front: ReactNode;
  back: ReactNode;
  /** Từ vựng của thẻ: có thì bấm "Chưa nhớ" sẽ lưu từ vào sổ tay */
  word?: Word;
}

interface Props {
  cards: FlashCard[];
  /** Danh từ chỉ đơn vị học: "từ", "chữ" */
  unit?: string;
  /** Lời nhắc dưới mặt trước khi chưa mở đáp án */
  hint?: string;
}

export function Flashcards({ cards, unit = 'từ', hint = 'Bấm để xem nghĩa' }: Props) {
  const progress = useProgress();
  const [onlyUnknown, setOnlyUnknown] = useState(false);
  const [autoSpeak, setAutoSpeak] = useState(true);
  const [seed, setSeed] = useState(0); // đổi seed để xáo lại
  const [index, setIndex] = useState(0);
  const [revealed, setRevealed] = useState(false);

  // Chốt danh sách thẻ khi bắt đầu một lượt, để việc đánh dấu "đã nhớ" không làm thẻ biến mất giữa chừng.
  const deck = useMemo(() => {
    const pool = onlyUnknown ? cards.filter((c) => !progress.known[c.id]) : cards;
    return seed === 0 ? pool : shuffle(pool);
  }, [cards, onlyUnknown, seed]);

  const card = deck[index];
  const finished = index >= deck.length;

  useEffect(() => {
    setIndex(0);
    setRevealed(false);
  }, [deck]);

  // Đọc một lần khi sang thẻ; mở/đóng đáp án không đọc lại.
  useEffect(() => {
    if (autoSpeak && card?.speak) speak(card.speak);
  }, [card, autoSpeak]);

  function go(delta: number) {
    setRevealed(false);
    setIndex((i) => Math.max(0, Math.min(deck.length, i + delta)));
  }

  function mark(known: boolean) {
    if (!card) return;
    setKnown(card.id, known);
    // Chưa nhớ thì đưa luôn vào sổ tay để ôn riêng.
    if (!known && card.word) saveWordNote(card.word);
    go(1);
  }

  useEffect(() => {
    function onKey(e: KeyboardEvent) {
      if (e.target instanceof HTMLInputElement || e.target instanceof HTMLSelectElement) return;
      // Để nút đang được focus tự xử lý Space/Enter, tránh bấm một lần mà chạy hai hành động.
      if (e.target instanceof HTMLButtonElement && (e.key === ' ' || e.key === 'Enter')) return;
      if (finished) return;
      if (e.key === ' ' || e.key === 'Enter') {
        e.preventDefault();
        setRevealed((f) => !f);
      } else if (e.key === 'ArrowRight') go(1);
      else if (e.key === 'ArrowLeft') go(-1);
      else if (e.key === '1') mark(false);
      else if (e.key === '2') mark(true);
    }
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  });

  const knownInDeck = deck.filter((w) => progress.known[w.id]).length;

  return (
    <div className="flash">
      <div className="toolbar">
        <label className="check">
          <input type="checkbox" checked={onlyUnknown} onChange={(e) => setOnlyUnknown(e.target.checked)} /> Chỉ {unit} chưa nhớ
        </label>
        <label className="check">
          <input type="checkbox" checked={autoSpeak} onChange={(e) => setAutoSpeak(e.target.checked)} /> Tự phát âm
        </label>
        <button type="button" className="btn btn-ghost" onClick={() => setSeed((s) => s + 1)}>
          🔀 Xáo thẻ
        </button>
      </div>

      {deck.length === 0 ? (
        <div className="empty">
          <p>🎉 Bạn đã nhớ hết các {unit} trong bộ này.</p>
          <button type="button" className="btn" onClick={() => setOnlyUnknown(false)}>
            Ôn lại tất cả
          </button>
        </div>
      ) : finished ? (
        <div className="empty">
          <p>
            Bạn đã xem hết {deck.length} thẻ. Đã nhớ {knownInDeck}/{deck.length} {unit}.
          </p>
          <div className="result-actions">
            <button type="button" className="btn btn-primary" onClick={() => setSeed((s) => s + 1)}>
              Xáo và ôn lại
            </button>
            {knownInDeck < deck.length && (
              <button
                type="button"
                className="btn"
                onClick={() => {
                  setOnlyUnknown(true);
                  setSeed((s) => s + 1);
                }}
              >
                Chỉ ôn {unit} chưa nhớ
              </button>
            )}
          </div>
        </div>
      ) : (
        <>
          <div className="flash-meta">
            <span>
              Thẻ {index + 1}/{deck.length}
            </span>
            <ProgressBar value={index} max={deck.length} label="Tiến độ flashcard" />
            {progress.known[card.id] && <span className="tag tag-ok">Đã nhớ</span>}
          </div>

          <div
            className={`flashcard ${revealed ? 'is-revealed' : ''}`}
            onClick={(e) => {
              // Bấm nút loa, nút Lưu trên thẻ thì không mở/đóng đáp án.
              if ((e.target as HTMLElement).closest('button, a')) return;
              setRevealed((r) => !r);
            }}
            role="button"
            tabIndex={0}
            aria-expanded={revealed}
          >
            <div className="flashcard-front">{card.front}</div>
            {revealed ? <div className="flashcard-answer">{card.back}</div> : <div className="flashcard-hint">👆 {hint}</div>}
          </div>

          <div className="flash-actions">
            <button type="button" className="btn" onClick={() => go(-1)} disabled={index === 0} aria-label="Thẻ trước">
              ←
            </button>
            <button
              type="button"
              className="btn btn-bad"
              onClick={() => mark(false)}
              title={card.word ? 'Chưa nhớ: lưu từ này vào Sổ tay từ khó' : undefined}
            >
              <kbd>1</kbd> Chưa nhớ{card.word && ' · 📒'}
            </button>
            <button type="button" className="btn btn-ok" onClick={() => mark(true)}>
              <kbd>2</kbd> Đã nhớ
            </button>
            <button type="button" className="btn" onClick={() => go(1)} aria-label="Thẻ sau">
              →
            </button>
          </div>
        </>
      )}
    </div>
  );
}
