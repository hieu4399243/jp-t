import { useState, type ReactNode } from 'react';
import { posLabel } from '../data/pos';
import type { Word } from '../data/types';
import { markOf, setMark, useProgress } from '../lib/progress';
import { findInSentence } from '../lib/text';
import { NoteButton } from './NoteButton';
import { RichText } from './RichText';
import { CheckForm, RevealBar, SelfCheckToggle, useSelfCheck } from './SelfCheck';
import { SpeakButton } from './SpeakButton';

type Filter = 'all' | 'unknown' | 'known';

const markNotes = { correct: '→ Đã thuộc', wrong: '→ Chưa thuộc' };

interface Props {
  words: Word[];
  /** Ẩn thanh công cụ (dùng cho kết quả tìm kiếm) */
  compact?: boolean;
  /** Nhãn phụ cho mỗi từ, ví dụ tên bộ từ vựng */
  extra?: (w: Word) => ReactNode;
  /** Tên phiên tự điền nghĩa, để giữ kết quả đang làm khi đổi tab hoặc tải lại trang. */
  sessionKey?: string;
}

export function WordList({ words, compact, extra, sessionKey }: Props) {
  const progress = useProgress();
  const [filter, setFilter] = useState<Filter>('all');
  const sc = useSelfCheck(sessionKey);

  const shown = words.filter((w) => filter === 'all' || markOf(progress, w.id) === filter);
  const knownCount = words.filter((w) => progress.known[w.id]).length;
  const unknownCount = words.filter((w) => progress.unknown[w.id]).length;

  return (
    <div>
      {!compact && (
        <div className="toolbar">
          <div className="segmented" role="group" aria-label="Lọc từ">
            <button type="button" className={filter === 'all' ? 'active' : ''} onClick={() => setFilter('all')}>
              Tất cả ({words.length})
            </button>
            <button type="button" className={filter === 'unknown' ? 'active' : ''} onClick={() => setFilter('unknown')}>
              Chưa thuộc ({unknownCount})
            </button>
            <button type="button" className={filter === 'known' ? 'active' : ''} onClick={() => setFilter('known')}>
              Đã thuộc ({knownCount})
            </button>
          </div>
          <SelfCheckToggle sc={sc} />
        </div>
      )}

      {shown.length === 0 && <p className="empty">Không có từ nào trong mục này.</p>}

      <ul className="words">
        {shown.map((w) => {
          const mark = markOf(progress, w.id);
          const masked = sc.hidden(w.id);
          return (
            <li key={w.id} className={`word ${mark === 'known' ? 'is-known' : mark === 'unknown' ? 'is-unknown' : ''}`}>
              <div className="word-main">
                <div className="word-head">
                  <span className="jp word-text">{w.word}</span>
                  <SpeakButton text={w.kana} size="sm" />
                  <NoteButton word={w} />
                </div>
                {w.word !== w.kana && <div className="jp word-kana">{w.kana}</div>}
                <div className="word-romaji">{w.romaji}</div>
                {w.pos && <div className="word-pos small">{posLabel(w.pos)}</div>}
                {w.masu && (
                  <div className="jp word-masu" title="Thể ます">
                    <span className="masu-label">ます</span> {w.masu}
                  </div>
                )}
              </div>

              <div className="word-body">
                {masked ? (
                  <CheckForm
                    label={`Nghĩa của “${w.word}”`}
                    onSubmit={(e) => {
                      // Gõ đúng thì đánh dấu Đã thuộc, gõ sai thì Chưa thuộc; gần đúng giữ nguyên.
                      const result = sc.check(e, w.id, w.meaning);
                      if (result === 'correct') setMark(w.id, 'known');
                      else if (result === 'wrong') setMark(w.id, 'unknown');
                    }}
                    onReveal={() => sc.reveal(w.id)}
                  />
                ) : (
                  <>
                    {sc.on && <RevealBar answer={sc.answer(w.id)} onHide={() => sc.hide(w.id)} notes={markNotes} />}
                    <div className="word-meaning">
                      {w.meaning}
                      {w.hanviet && <span className="hanviet">{w.hanviet}</span>}
                    </div>
                    {w.origin && <div className="small muted">Từ gốc: {w.origin}</div>}
                    {w.note && (
                      <div className="word-note small">
                        <RichText text={w.note} />
                      </div>
                    )}
                    {w.example &&
                      [w.example, ...(w.moreExamples ?? [])].map((ex, i) => (
                        <div key={i} className="example">
                          <div className="jp">
                            <span>
                              <Highlighted sentence={ex.jp} word={w.word} />
                            </span>
                            <SpeakButton text={ex.jp} size="sm" label="Nghe câu ví dụ" />
                          </div>
                          <div className="muted small">{ex.vi}</div>
                        </div>
                      ))}
                  </>
                )}
                {extra && <div className="word-extra">{extra(w)}</div>}
              </div>

              <div className="mark-toggle" role="group" aria-label={`Đánh dấu “${w.word}”`}>
                <button
                  type="button"
                  className={`mark-btn mark-unknown ${mark === 'unknown' ? 'active' : ''}`}
                  aria-pressed={mark === 'unknown'}
                  onClick={() => setMark(w.id, mark === 'unknown' ? null : 'unknown')}
                >
                  Chưa thuộc
                </button>
                <button
                  type="button"
                  className={`mark-btn mark-known ${mark === 'known' ? 'active' : ''}`}
                  aria-pressed={mark === 'known'}
                  onClick={() => setMark(w.id, mark === 'known' ? null : 'known')}
                >
                  Đã thuộc
                </button>
              </div>
            </li>
          );
        })}
      </ul>
    </div>
  );
}

function Highlighted({ sentence, word }: { sentence: string; word: string }) {
  const m = findInSentence(sentence, word);
  if (!m) return <>{sentence}</>;
  return (
    <>
      {sentence.slice(0, m.start)}
      <mark>{sentence.slice(m.start, m.end)}</mark>
      {sentence.slice(m.end)}
    </>
  );
}
