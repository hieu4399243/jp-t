import { Link } from '../components/Link';
import { ProgressBar } from '../components/ProgressBar';
import { defaultTab } from '../data/level';
import { roadmap, type RoadmapStop } from '../data/levels';
import { countKnown, useProgress, type Progress } from '../lib/progress';
import { hubRoute } from '../lib/router';
import { levelStats } from './HubPage';

/** Trang chủ: lộ trình N5 → N1, mỗi trạm là một cấp. Bấm trạm đã mở để vào trang của cấp đó. */
export function HomePage() {
  const progress = useProgress();
  return (
    <>
      <section className="home-head">
        <span className="badge">Lộ trình JLPT · Miễn phí</span>
        <h1>Lộ trình học tiếng Nhật</h1>
        <p className="lead">
          Đi từng chặng từ N5 đến N1. Mỗi chặng là một trang riêng gồm chữ Hán, từ vựng, ngữ pháp, flashcard và trắc nghiệm. Tiến độ tự lưu trên máy
          bạn.
        </p>
      </section>

      <ol className="roadmap" aria-label="Lộ trình từ N5 đến N1">
        {roadmap.map((stop, i) => (
          <Stop key={stop.id} stop={stop} index={i} nextOpen={Boolean(roadmap[i + 1]?.level)} progress={progress} />
        ))}
      </ol>
    </>
  );
}

function Stop({ stop, index, nextOpen, progress }: { stop: RoadmapStop; index: number; nextOpen: boolean; progress: Progress }) {
  const { level } = stop;
  const ids = level ? [...level.words, ...level.kanji].map((x) => x.id) : [];
  const known = countKnown(progress, ids);
  const place = index === 0 ? 'Xuất phát' : index === roadmap.length - 1 ? 'Đích' : '';
  const status = level ? (known > 0 ? 'Đang học' : 'Bắt đầu tại đây') : place;

  const content = (
    <>
      <span className="stop-node" aria-hidden="true">
        {stop.label}
      </span>
      <div className="stop-body">
        <span className="stop-step">
          Chặng {index + 1}
          {status && ` · ${status}`}
        </span>
        <h2 className="stop-title">
          {stop.label} <span>{stop.name}</span>
        </h2>
        <p className="stop-summary">{stop.summary}</p>
        {level ? (
          <>
            <ul className="stop-stats">
              {levelStats(level).map((s) => (
                <li key={s.label}>
                  <strong>{s.value}</strong>
                  <span>{s.label}</span>
                </li>
              ))}
            </ul>
            <div className="stop-progress">
              <span>
                Đã nhớ <strong>{known}</strong>/{ids.length} từ và chữ Hán
              </span>
              <ProgressBar value={known} max={ids.length} label="Đã nhớ" />
            </div>
            <span className="btn btn-primary stop-cta">
              {known > 0 ? 'Học tiếp' : 'Vào học'} {stop.label} →
            </span>
          </>
        ) : (
          <span className="tag stop-soon">Sắp có</span>
        )}
      </div>
    </>
  );

  return (
    <li className={`stop ${level ? 'is-open' : 'is-soon'} ${nextOpen ? 'next-open' : ''}`}>
      {level ? (
        <Link to={hubRoute(level.id, defaultTab(level))} className="stop-link">
          {content}
        </Link>
      ) : (
        <div className="stop-link">{content}</div>
      )}
    </li>
  );
}
