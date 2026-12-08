import type { Kanji, Word } from '../data/types';
import type { FlashCard } from './Flashcards';
import { NoteButton } from './NoteButton';
import { RichText } from './RichText';
import { SpeakButton } from './SpeakButton';

/** Thẻ flashcard cho một từ vựng. */
export function wordCard(w: Word): FlashCard {
  const kanaLine = w.word !== w.kana && <div className="jp card-kana">{w.kana}</div>;
  const extra = (
    <>
      {w.masu && <div className="jp card-sub">Thể ます: {w.masu}</div>}
      {w.hanviet && <div className="tag">Hán Việt: {w.hanviet}</div>}
      {w.origin && <div className="muted small">Từ gốc: {w.origin}</div>}
      {w.note && (
        <div className="muted small">
          <RichText text={w.note} />
        </div>
      )}
    </>
  );
  return {
    id: w.id,
    word: w,
    speak: w.kana,
    jp: (
      <div className="side">
        <div className="jp card-word">{w.word}</div>
        <div className="card-actions">
          <SpeakButton text={w.kana} />
          <NoteButton word={w} />
        </div>
      </div>
    ),
    jpBack: (
      <div className="side">
        {kanaLine}
        <div className="card-romaji">{w.romaji}</div>
        <div className="card-meaning big">{w.meaning}</div>
        {extra}
        {w.example && (
          <div className="card-example">
            <div className="jp">{w.example.jp}</div>
            <div className="muted small">{w.example.vi}</div>
          </div>
        )}
      </div>
    ),
    vi: (
      <div className="side">
        <div className="card-meaning big">{w.meaning}</div>
        {w.hanviet && <div className="muted">Hán Việt: {w.hanviet}</div>}
      </div>
    ),
    viBack: (
      <div className="side">
        <div className="jp card-word">{w.word}</div>
        {kanaLine}
        <div className="card-romaji">{w.romaji}</div>
        <SpeakButton text={w.kana} />
        {w.masu && <div className="jp card-sub">Thể ます: {w.masu}</div>}
      </div>
    ),
  };
}

function Readings({ k }: { k: Kanji }) {
  return (
    <dl className="readings">
      {k.on.length > 0 && (
        <div>
          <dt>On</dt>
          <dd className="jp">{k.on.join('、')}</dd>
        </div>
      )}
      {k.kun.length > 0 && (
        <div>
          <dt>Kun</dt>
          <dd className="jp">{k.kun.join('、')}</dd>
        </div>
      )}
    </dl>
  );
}

function KanjiWords({ k, max = 3 }: { k: Kanji; max?: number }) {
  return (
    <ul className="card-kanji-words">
      {k.words.slice(0, max).map((w) => (
        <li key={w.word}>
          <span className="jp">{w.word}</span> <span className="jp muted">{w.kana}</span> <span>{w.meaning}</span>
        </li>
      ))}
    </ul>
  );
}

/** Thẻ flashcard cho một chữ Hán: mặt trước là chữ, mặt sau là âm Hán Việt, âm On/Kun và từ ví dụ. */
export function kanjiCard(k: Kanji): FlashCard {
  const hv = k.hanviet || 'Chữ quốc tự (không có âm Hán Việt)';
  return {
    id: k.id,
    speak: k.words[0]?.kana,
    jp: (
      <div className="side">
        <div className="jp card-kanji">{k.char}</div>
      </div>
    ),
    jpBack: (
      <div className="side">
        <div className="card-meaning big">{hv}</div>
        <Readings k={k} />
        <KanjiWords k={k} />
      </div>
    ),
    vi: (
      <div className="side">
        <div className="card-meaning big">{hv}</div>
        <div className="muted small">{k.words.map((w) => w.meaning).slice(0, 2).join(' · ')}</div>
      </div>
    ),
    viBack: (
      <div className="side">
        <div className="jp card-kanji">{k.char}</div>
        <Readings k={k} />
        <KanjiWords k={k} max={2} />
      </div>
    ),
  };
}
