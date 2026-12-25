import { useState } from 'react';
import type { KaiwaMedia } from '../data/types';

/**
 * Bài nghe, video của giáo trình, phát ngay trong trang bằng trình xem của Google Drive nên người học không phải tải về,
 * web cũng không chứa file. Drive chặn thẻ <audio>/<video> trỏ thẳng vào file từ trang khác, vì vậy phải nhúng khung.
 * Chỉ tải khung khi bấm nghe.
 */
export function LessonMedia({ media }: { media: KaiwaMedia[] }) {
  const [open, setOpen] = useState<string | null>(null);
  const current = media.find((m) => m.drive === open);
  const groups = [...new Set(media.map((m) => m.group))];
  return (
    <section className="card media-card" aria-labelledby="bai-nghe">
      <h2 id="bai-nghe">🎧 Video, bài nghe giáo trình</h2>
      {groups.map((group) => (
        <div key={group ?? ''} className="media-group">
          {group && <h3 className="jp-mixed">{group}</h3>}
          <div className="media-list">
            {media
              .filter((m) => m.group === group)
              .map((m) => (
                <button
                  key={m.drive}
                  type="button"
                  className={`btn btn-sm jp-mixed ${m === current ? 'btn-primary' : ''}`}
                  aria-expanded={m === current}
                  onClick={() => setOpen(m === current ? null : m.drive)}
                >
                  {m === current ? '✕' : m.kind === 'video' ? '🎬' : '▶'} {m.label}
                </button>
              ))}
          </div>
        </div>
      ))}
      {current && (
        <>
          <iframe
            key={current.drive}
            className={`media-frame media-${current.kind}`}
            src={`https://drive.google.com/file/d/${current.drive}/preview`}
            title={current.label}
            allow="autoplay; fullscreen"
            allowFullScreen
          />
          <p className="media-note small muted">
            Bấm nút phát trong khung. Không phát được thì{' '}
            <a href={`https://drive.google.com/file/d/${current.drive}/view`} target="_blank" rel="noreferrer">
              mở trên Google Drive
            </a>
            .
          </p>
        </>
      )}
    </section>
  );
}
