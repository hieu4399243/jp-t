import { useRef, useState, type PointerEvent } from 'react';
import { JourneyMap, MAP, spots } from '../components/JourneyMap';
import { Link } from '../components/Link';
import { ProgressBar } from '../components/ProgressBar';
import { docs } from '../data/documents';
import { defaultTab, levelTabs } from '../data/level';
import { roadmap, type RoadmapStop } from '../data/levels';
import { countKnown, useProgress, type Progress } from '../lib/progress';
import { hubRoute, tabInfo } from '../lib/router';
import { levelStats } from './HubPage';

function knownOf(stop: RoadmapStop, progress: Progress) {
  const ids = stop.level ? [...stop.level.words, ...stop.level.kanji].map((x) => x.id) : [];
  return { known: countKnown(progress, ids), total: ids.length };
}

function reducedMotion() {
  return window.matchMedia('(prefers-reduced-motion: reduce)').matches;
}

/** Trang chủ: bản đồ hành trình N5 → N1. Bấm trạm đã mở để vào trang của cấp đó. */
export function HomePage() {
  const progress = useProgress();
  // Trạm hiện tại: chặng mở xa nhất đã có tiến độ, chưa học gì thì chặng mở đầu tiên.
  const open = roadmap.map((s, i) => (s.level ? i : -1)).filter((i) => i >= 0);
  const started = open.filter((i) => knownOf(roadmap[i], progress).known > 0);
  const current = started.at(-1) ?? open[0] ?? 0;
  const [selected, setSelected] = useState(current);
  const [hovered, setHovered] = useState<number | null>(null);
  const boardRef = useRef<HTMLDivElement>(null);
  const shown = hovered ?? selected;

  // Bản đồ nghiêng nhẹ theo chuột.
  function tilt(e: PointerEvent<HTMLDivElement>) {
    const board = boardRef.current;
    if (!board || e.pointerType !== 'mouse' || reducedMotion()) return;
    const r = e.currentTarget.getBoundingClientRect();
    const px = (e.clientX - r.left) / r.width - 0.5;
    const py = (e.clientY - r.top) / r.height - 0.5;
    board.style.setProperty('--ry', `${(px * 7).toFixed(2)}deg`);
    board.style.setProperty('--tilt', `${(-py * 5).toFixed(2)}deg`);
  }

  function untilt() {
    boardRef.current?.style.removeProperty('--ry');
    boardRef.current?.style.removeProperty('--tilt');
    setHovered(null);
  }

  return (
    <>
      <section className="home-head">
        <span className="badge">Lộ trình JLPT · Miễn phí</span>
        <h1>Hành trình chinh phục tiếng Nhật</h1>
      </section>

      <div className="journey" onPointerMove={tilt} onPointerLeave={untilt}>
        <div className="journey-board" ref={boardRef}>
          <JourneyMap />
          <ol className="journey-stops" aria-label="Lộ trình từ Cơ bản, N5 đến N1">
            {roadmap.map((stop, i) => (
              <MapStop
                key={stop.id}
                stop={stop}
                index={i}
                current={i === current}
                active={i === shown}
                progress={progress}
                onPreview={setHovered}
                onSelect={setSelected}
              />
            ))}
          </ol>
        </div>
      </div>

      <StopPanel key={shown} stop={roadmap[shown]} index={shown} progress={progress} />

      {docs.length > 0 && (
        <Link to={{ page: 'docs' }} className="card home-docs">
          <span className="set-icon" aria-hidden="true">
            📚
          </span>
          <span className="home-docs-text">
            <strong>Tài liệu PDF</strong>
            <span className="muted small">{docs.length} tài liệu miễn phí. Xem thử từng trang ngay trên web, ưng rồi mới tải về.</span>
          </span>
          <span className="home-docs-arrow" aria-hidden="true">
            →
          </span>
        </Link>
      )}
    </>
  );
}

interface StopProps {
  stop: RoadmapStop;
  index: number;
  current: boolean;
  active: boolean;
  progress: Progress;
  onPreview: (i: number | null) => void;
  onSelect: (i: number) => void;
}

function MapStop({ stop, index, current, active, progress, onPreview, onSelect }: StopProps) {
  const spot = spots[index];
  const { known } = knownOf(stop, progress);
  const label = current ? (known > 0 ? 'Đang học' : 'Bắt đầu') : stop.level ? stop.name : 'Sắp có';
  const cls = ['jstop', stop.level ? 'is-open' : 'is-locked', current ? 'is-current' : '', active ? 'is-active' : ''].join(' ');
  return (
    <li
      className={cls}
      style={{ left: `${(spot.x / MAP.w) * 100}%`, top: `${(spot.y / MAP.h) * 100}%`, ['--i' as string]: index }}
      onMouseEnter={() => onPreview(index)}
    >
      <div className="jstop-pop">
        <span className="jstop-label">{label}</span>
        {stop.level ? (
          <Link
            to={hubRoute(stop.level.id, defaultTab(stop.level))}
            className="jstop-btn"
            aria-label={`Vào học ${stop.label} · ${stop.name}`}
            onFocus={() => onPreview(index)}
            onBlur={() => onPreview(null)}
          >
            {stop.mark ?? stop.label}
          </Link>
        ) : (
          <button
            type="button"
            className="jstop-btn"
            aria-label={`${stop.label} · ${stop.name}: sắp có`}
            onClick={() => onSelect(index)}
            onFocus={() => onPreview(index)}
            onBlur={() => onPreview(null)}
          >
            {stop.mark ?? stop.label}
            <span className="jstop-lock" aria-hidden="true">
              🔒
            </span>
          </button>
        )}
      </div>
    </li>
  );
}

function StopPanel({ stop, index, progress }: { stop: RoadmapStop; index: number; progress: Progress }) {
  const { level } = stop;
  const { known, total } = knownOf(stop, progress);
  const place = index === 0 ? 'Xuất phát' : index === roadmap.length - 1 ? 'Đỉnh Phú Sĩ' : '';
  return (
    <section className={`journey-panel ${level ? 'is-open' : 'is-locked'}`} aria-label={`Chặng ${index + 1}: ${stop.label}`}>
      <div className="jpanel-main">
        <span className="stop-step">
          Chặng {index + 1}
          {place && ` · ${place}`}
        </span>
        <h2 className="stop-title">
          {stop.label} <span>{stop.name}</span>
        </h2>
        <p className="stop-summary">{stop.summary}</p>
        {level ? (
          levelTabs(level).length > 1 && (
            <div className="chips">
              {levelTabs(level).map((t) => (
                <Link key={t} to={hubRoute(level.id, t)} className="chip">
                  {tabInfo[t].short}
                </Link>
              ))}
            </div>
          )
        ) : (
          <p className="small muted">Nội dung {stop.label} đang được soạn. Trong lúc chờ, hãy học các chặng đã mở.</p>
        )}
      </div>
      {level ? (
        <div className="jpanel-side">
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
              Đã nhớ <strong>{known}</strong>/{total} {level.kanji.length > 0 ? 'từ và chữ Hán' : 'câu và chữ cái'}
            </span>
            <ProgressBar value={known} max={total} label="Đã nhớ" />
          </div>
          <Link to={hubRoute(level.id, defaultTab(level))} className="btn btn-primary btn-3d stop-cta">
            {known > 0 ? 'Học tiếp' : 'Vào học'} {stop.label} →
          </Link>
        </div>
      ) : (
        <span className="tag stop-soon">🔒 Sắp có</span>
      )}
    </section>
  );
}
