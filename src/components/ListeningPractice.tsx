import { useEffect, useState } from 'react';
import type { Example, ListeningLesson } from '../data/types';
import { speakAll, speechSupported, stopSpeaking } from '../lib/speech';
import { plainText, RichText } from './RichText';
import { VoiceNotice } from './VoiceNotice';

type Part = 'words' | 'sentences' | 'dialog';

const parts: { id: Part; label: string }[] = [
  { id: 'words', label: 'Từ vựng' },
  { id: 'sentences', label: 'Mẫu câu' },
  { id: 'dialog', label: 'Nghe hiểu' },
];
const rates = [
  { value: 0.65, label: 'Chậm' },
  { value: 0.85, label: 'Vừa' },
  { value: 1, label: 'Tự nhiên' },
];

/** Từ đứng một mình đọc theo furigana để máy khỏi chọn nhầm âm; câu thì giữ chữ Hán cho đúng ngữ điệu. */
const spoken = (part: Part, jp: string) => (part === 'words' ? jp.replace(/\{[^{}|]+\|([^{}|]+)\}/g, '$1') : plainText(jp));

/** Luyện nghe do JP-T soạn: nghe trước, rồi mới mở chữ ra xem. */
export function ListeningPractice({ lesson }: { lesson: ListeningLesson }) {
  const [part, setPart] = useState<Part>('words');
  const [rate, setRate] = useState(0.85);
  const [playing, setPlaying] = useState<number | null>(null);
  const [shown, setShown] = useState(false);
  const [picked, setPicked] = useState<number | null>(null);
  // Rời bài thì thôi đọc.
  useEffect(() => stopSpeaking, []);
  if (!speechSupported()) return null;

  const lines: (Example & { speaker?: string })[] = lesson[part];
  const heading = `luyen-nghe-${lesson.id}`;

  function play(from: number, to = lines.length) {
    speakAll(
      lines.slice(from, to).map((l) => spoken(part, l.jp)),
      rate,
      (i) => setPlaying(i === null ? null : from + i),
    );
  }
  function open(next: Part) {
    stopSpeaking();
    setPlaying(null);
    setPart(next);
    setShown(false);
  }

  return (
    <section className="card listening" aria-labelledby={heading}>
      <h2 id={heading}>🔊 Luyện nghe cùng JP-T · Bài {lesson.id}</h2>
      <p className="small muted">Nghe trước, đoán nghĩa rồi mới hiện chữ. Nội dung do JP-T soạn theo ngữ pháp của bài, đọc bằng giọng máy.</p>
      <VoiceNotice />
      <div className="chips" role="group" aria-label="Phần nghe">
        {parts.map((p) => (
          <button key={p.id} type="button" className={`chip ${part === p.id ? 'active' : ''}`} aria-pressed={part === p.id} onClick={() => open(p.id)}>
            {p.label}
          </button>
        ))}
      </div>
      <div className="listening-controls">
        {playing === null ? (
          <button type="button" className="btn btn-primary btn-sm" onClick={() => play(0)}>
            ▶ Nghe cả phần
          </button>
        ) : (
          <button type="button" className="btn btn-sm" onClick={stopSpeaking}>
            ■ Dừng
          </button>
        )}
        <button type="button" className="btn btn-sm" aria-pressed={shown} onClick={() => setShown(!shown)}>
          {shown ? 'Ẩn chữ' : 'Hiện chữ và nghĩa'}
        </button>
        <label className="small">
          Tốc độ{' '}
          <select value={rate} onChange={(e) => setRate(Number(e.target.value))}>
            {rates.map((r) => (
              <option key={r.value} value={r.value}>
                {r.label}
              </option>
            ))}
          </select>
        </label>
      </div>
      <ol className="listening-lines">
        {lines.map((l, i) => (
          <li key={`${part}-${i}`} className={playing === i ? 'is-playing' : undefined}>
            <button type="button" className="btn btn-sm" onClick={() => play(i, i + 1)} aria-label={`Nghe câu ${i + 1}`}>
              ▶ {l.speaker ?? i + 1}
            </button>
            {shown ? (
              <div>
                <div className="jp">
                  <RichText text={l.jp} />
                </div>
                <div className="small muted">{l.vi}</div>
              </div>
            ) : (
              <span className="muted" aria-hidden="true">
                · · ·
              </span>
            )}
          </li>
        ))}
      </ol>
      {part === 'dialog' && (
        <div className="listening-question">
          <p>
            <strong className="jp">
              <RichText text={lesson.question.jp} />
            </strong>
            <br />
            <span className="small muted">{lesson.question.vi}</span>
          </p>
          <div className="listening-options">
            {lesson.options.map((o, i) => (
              <button
                key={o.jp}
                type="button"
                className={`btn jp ${picked === null ? '' : o.correct ? 'btn-ok' : picked === i ? 'btn-bad' : ''}`}
                disabled={picked !== null}
                onClick={() => setPicked(i)}
              >
                <RichText text={o.jp} />
              </button>
            ))}
          </div>
          <div role="status" className="small">
            {picked !== null && (lesson.options[picked].correct ? '✓ Đúng rồi.' : '✗ Chưa đúng, đáp án đúng tô xanh. Nghe lại hội thoại nhé.')}{' '}
            {picked !== null && (
              <button type="button" className="link-btn" onClick={() => setPicked(null)}>
                Làm lại
              </button>
            )}
          </div>
        </div>
      )}
    </section>
  );
}
