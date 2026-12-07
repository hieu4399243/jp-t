import { useEffect, useMemo, useState } from 'react';
import type { Word } from '../data/types';
import { setKnown, useProgress } from '../lib/progress';
import { shuffle } from '../lib/random';
import { speak } from '../lib/speech';
import { ProgressBar } from './ProgressBar';
import { SpeakButton } from './SpeakButton';

interface Props {
  words: Word[];
}

type Front = 'jp' | 'vi';

export function Flashcards({ words }: Props) {
  const progress = useProgress();
  const [front, setFront] = useState<Front>('jp');
  const [onlyUnknown, setOnlyUnknown] = useState(false);
  const [autoSpeak, setAutoSpeak] = useState(true);
  const [seed, setSeed] = useState(0); // đổi seed để xáo lại
  const [index, setIndex] = useState(0);
  const [flipped, setFlipped] = useState(false);

  // Chốt danh sách thẻ khi bắt đầu một lượt, để việc đánh dấu "đã nhớ" không làm thẻ biến mất giữa chừng.
  const deck = useMemo(() => {
    const pool = onlyUnknown ? words.filter((w) => !progress.known[w.id]) : words;
    return seed === 0 ? pool : shuffle(pool);
  }, [words, onlyUnknown, seed]);

  const card = deck[index];
  const finished = index >= deck.length;

  useEffect(() => {
    setIndex(0);
    setFlipped(false);
  }, [deck]);

  // Phát âm khi mặt tiếng Nhật hiện ra.
  useEffect(() => {
    if (!card || !autoSpeak) return;
    if ((front === 'jp' && !flipped) || (front === 'vi' && flipped)) speak(card.kana);
  }, [card, flipped, front, autoSpeak]);

  function go(delta: number) {
    setFlipped(false);
    setIndex((i) => Math.max(0, Math.min(deck.length, i + delta)));
  }

  function mark(known: boolean) {
    if (!card) return;
    setKnown(card.id, known);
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
        setFlipped((f) => !f);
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
        <div className="segmented" role="group" aria-label="Mặt trước của thẻ">
          <button type="button" className={front === 'jp' ? 'active' : ''} onClick={() => setFront('jp')}>
            Mặt trước: Nhật
          </button>
          <button type="button" className={front === 'vi' ? 'active' : ''} onClick={() => setFront('vi')}>
            Mặt trước: Việt
          </button>
        </div>
        <label className="check">
          <input type="checkbox" checked={onlyUnknown} onChange={(e) => setOnlyUnknown(e.target.checked)} /> Chỉ từ chưa nhớ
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
          <p>🎉 Bạn đã nhớ hết các từ trong bộ này.</p>
          <button type="button" className="btn" onClick={() => setOnlyUnknown(false)}>
            Ôn lại tất cả
          </button>
        </div>
      ) : finished ? (
        <div className="empty">
          <p>
            Bạn đã xem hết {deck.length} thẻ. Đã nhớ {knownInDeck}/{deck.length} từ.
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
                Chỉ ôn từ chưa nhớ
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
            className={`card3d ${flipped ? 'is-flipped' : ''}`}
            onClick={() => setFlipped((f) => !f)}
            role="button"
            tabIndex={0}
            aria-label={flipped ? 'Mặt sau của thẻ, bấm để lật lại' : 'Mặt trước của thẻ, bấm để lật'}
          >
            <div className="card-face card-front">{front === 'jp' ? <JpSide word={card} /> : <ViSide word={card} />}</div>
            <div className="card-face card-back">{front === 'jp' ? <DetailSide word={card} /> : <JpSide word={card} withDetail />}</div>
          </div>
          <p className="muted small center">Bấm vào thẻ hoặc nhấn Space để lật · ← → để chuyển thẻ · 1/2 để đánh dấu</p>

          <div className="flash-actions">
            <button type="button" className="btn" onClick={() => go(-1)} disabled={index === 0} aria-label="Thẻ trước">
              ←
            </button>
            <button type="button" className="btn btn-bad" onClick={() => mark(false)}>
              <kbd>1</kbd> Chưa nhớ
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

function JpSide({ word, withDetail }: { word: Word; withDetail?: boolean }) {
  return (
    <div className="side">
      <div className="jp card-word">{word.word}</div>
      {withDetail && word.word !== word.kana && <div className="jp card-kana">{word.kana}</div>}
      {withDetail && <div className="card-romaji">{word.romaji}</div>}
      <SpeakButton text={word.kana} />
      {withDetail && <div className="card-meaning">{word.meaning}</div>}
    </div>
  );
}

function ViSide({ word }: { word: Word }) {
  return (
    <div className="side">
      <div className="card-meaning big">{word.meaning}</div>
      {word.hanviet && <div className="muted">Hán Việt: {word.hanviet}</div>}
    </div>
  );
}

function DetailSide({ word }: { word: Word }) {
  return (
    <div className="side">
      {word.word !== word.kana && <div className="jp card-kana">{word.kana}</div>}
      <div className="card-romaji">{word.romaji}</div>
      <div className="card-meaning big">{word.meaning}</div>
      {word.hanviet && <div className="tag">Hán Việt: {word.hanviet}</div>}
      {word.example && (
        <div className="card-example">
          <div className="jp">{word.example.jp}</div>
          <div className="muted small">{word.example.vi}</div>
        </div>
      )}
    </div>
  );
}
