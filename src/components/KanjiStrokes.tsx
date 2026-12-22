import { useEffect, useLayoutEffect, useRef, useState, type PointerEvent } from 'react';
import { useStrokes, type StrokeData } from '../lib/strokes';

/** Các khối vẽ chữ Hán bằng nét của KanjiVG (khung 109×109): hoạt hình thứ tự nét, bảng từng nét, ô tập viết, mảnh thành phần. */

const VIEW = '0 0 109 109';
/** Thời gian vẽ một nét (ms); mỗi nét dành 20% cuối để nghỉ trước nét sau. */
const STROKE_MS = 700;

interface SvgProps {
  data: StrokeData;
  /** Số nét đã vẽ (có thể lẻ: nét đang vẽ dở); bỏ trống là vẽ đủ */
  progress?: number;
  /** Vẽ mờ cả chữ phía dưới */
  ghost?: boolean;
  /** Tô màu theo thành phần (kv-part-0, kv-part-1...) */
  colorParts?: boolean;
  /** Nét được tô nổi */
  highlight?: number;
  /** Hiện số thứ tự của các nét đã vẽ */
  numbers?: boolean;
  /** Chỉ vẽ các nét thuộc những thành phần này */
  onlyParts?: number[];
  className?: string;
  label?: string;
}

export function StrokeSvg({ data, progress, ghost, colorParts, highlight, numbers, onlyParts, className, label }: SvgProps) {
  const total = data.s.length;
  const p = progress ?? total;
  const shown = (i: number) => !onlyParts || onlyParts.includes(data.c[i]);
  return (
    <svg
      viewBox={VIEW}
      className={`kv-svg ${className ?? ''}`}
      role={label ? 'img' : undefined}
      aria-label={label}
      aria-hidden={label ? undefined : true}
    >
      {ghost && <g className="kv-ghost">{data.s.map((d, i) => shown(i) && <path key={i} d={d} />)}</g>}
      <g className="kv-ink">
        {data.s.map((d, i) => {
          if (!shown(i)) return null;
          const f = Math.max(0, Math.min(1, (p - i) * 1.25));
          if (f === 0) return null;
          const cls = i === highlight ? 'kv-current' : colorParts && data.c[i] >= 0 ? `kv-part-${data.c[i] % 4}` : '';
          return <path key={i} d={d} className={cls} pathLength={1} style={f < 1 ? { strokeDasharray: 1, strokeDashoffset: 1 - f } : undefined} />;
        })}
      </g>
      {numbers && (
        <g className="kv-numbers">
          {data.n.map(
            (pos, i) =>
              pos &&
              i < p && (
                <text key={i} x={pos[0]} y={pos[1]}>
                  {i + 1}
                </text>
              ),
          )}
        </g>
      )}
    </svg>
  );
}

function prefersReducedMotion(): boolean {
  return typeof window !== 'undefined' && window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
}

/** Hoạt hình thứ tự nét: tự chạy một lần khi mở, có nút tạm dừng, phát lại, lùi/tới từng nét. */
export function StrokeAnimator({ data, char }: { data: StrokeData; char: string }) {
  const total = data.s.length;
  const reduced = prefersReducedMotion();
  const pos = useRef(reduced ? total : 0);
  const [progress, setProgress] = useState(pos.current);
  const [playing, setPlaying] = useState(!reduced);

  useEffect(() => {
    if (!playing) return;
    let raf = 0;
    let last = performance.now();
    const tick = (t: number) => {
      pos.current = Math.min(total, pos.current + (t - last) / STROKE_MS);
      last = t;
      setProgress(pos.current);
      if (pos.current >= total) {
        setPlaying(false);
        return;
      }
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [playing, total]);

  function jump(to: number) {
    setPlaying(false);
    pos.current = Math.max(0, Math.min(total, to));
    setProgress(pos.current);
  }

  function replay() {
    pos.current = 0;
    setProgress(0);
    setPlaying(true);
  }

  const done = Math.min(total, Math.floor(progress + 0.001));
  return (
    <div className="kv-animator">
      <div className="kv-box kv-box-lg">
        <StrokeSvg data={data} progress={progress} ghost colorParts numbers label={`Thứ tự nét chữ ${char}`} />
      </div>
      <div className="kv-controls">
        <button type="button" className="btn btn-sm btn-primary" onClick={replay}>
          ▶ Phát lại
        </button>
        {progress < total && (
          <button type="button" className="btn btn-sm" onClick={() => setPlaying((x) => !x)}>
            {playing ? '⏸ Tạm dừng' : '▶ Tiếp tục'}
          </button>
        )}
        <span className="kv-step-btns">
          <button type="button" className="btn btn-sm" onClick={() => jump(Math.ceil(progress) - 1)} disabled={progress <= 0} aria-label="Nét trước">
            ‹
          </button>
          <button
            type="button"
            className="btn btn-sm"
            onClick={() => jump(Math.floor(progress) + 1)}
            disabled={progress >= total}
            aria-label="Nét sau"
          >
            ›
          </button>
        </span>
        <span className="kv-count" aria-live="polite">
          {done}/{total} nét
        </span>
      </div>
    </div>
  );
}

/** Bảng thứ tự nét: ô thứ i vẽ i nét đầu, nét mới nhất tô nổi. */
export function StrokeSteps({ data }: { data: StrokeData }) {
  return (
    <ol className="kv-steps" aria-label="Từng nét theo thứ tự">
      {data.s.map((_, i) => (
        <li key={i}>
          <div className="kv-box kv-box-sm">
            <StrokeSvg data={data} progress={i + 1} highlight={i} ghost />
          </div>
          <span className="kv-step-no">{i + 1}</span>
        </li>
      ))}
    </ol>
  );
}

/** Ô tập viết: vẽ bằng chuột hoặc ngón tay; `guide` hiện chữ mờ để tô theo. */
export function WritingPad({ data, guide, label }: { data: StrokeData; guide: boolean; label: string }) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const drawing = useRef(false);
  const [dirty, setDirty] = useState(false);

  // Canvas theo đúng kích thước hiển thị (và mật độ điểm ảnh) để nét không bị nhoè.
  useEffect(() => {
    const el = canvas.current;
    if (!el) return;
    const fit = () => {
      const ratio = window.devicePixelRatio || 1;
      const { width } = el.getBoundingClientRect();
      if (!width) return;
      const img = el.width ? el.getContext('2d')?.getImageData(0, 0, el.width, el.height) : undefined;
      el.width = el.height = Math.round(width * ratio);
      const ctx = el.getContext('2d');
      if (!ctx) return;
      ctx.lineCap = 'round';
      ctx.lineJoin = 'round';
      ctx.lineWidth = (width / 109) * 4.2 * ratio;
      ctx.strokeStyle = getComputedStyle(el).color;
      if (img && img.width === el.width) ctx.putImageData(img, 0, 0);
    };
    fit();
    const ro = new ResizeObserver(fit);
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  function point(e: PointerEvent<HTMLCanvasElement>) {
    const el = e.currentTarget;
    const r = el.getBoundingClientRect();
    return [((e.clientX - r.left) / r.width) * el.width, ((e.clientY - r.top) / r.height) * el.height] as const;
  }

  function down(e: PointerEvent<HTMLCanvasElement>) {
    const ctx = e.currentTarget.getContext('2d');
    if (!ctx) return;
    e.currentTarget.setPointerCapture(e.pointerId);
    drawing.current = true;
    const [x, y] = point(e);
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.lineTo(x, y);
    ctx.stroke();
    setDirty(true);
  }

  function move(e: PointerEvent<HTMLCanvasElement>) {
    if (!drawing.current) return;
    const ctx = e.currentTarget.getContext('2d');
    const [x, y] = point(e);
    ctx?.lineTo(x, y);
    ctx?.stroke();
  }

  function clear() {
    const el = canvas.current;
    el?.getContext('2d')?.clearRect(0, 0, el.width, el.height);
    setDirty(false);
  }

  return (
    <div className="kv-pad">
      <div className="kv-box kv-pad-box">
        {guide && <StrokeSvg data={data} progress={0} ghost />}
        <canvas
          ref={canvas}
          aria-label={label}
          onPointerDown={down}
          onPointerMove={move}
          onPointerUp={() => (drawing.current = false)}
          onPointerCancel={() => (drawing.current = false)}
        />
      </div>
      <button type="button" className="link-btn small" onClick={clear} disabled={!dirty}>
        Xoá
      </button>
    </div>
  );
}

/** Một thành phần của chữ, vẽ bằng chính các nét của chữ đó và phóng vừa khung. */
export function KanjiPiece({ char, part, fallback, colored }: { char: string; part: number; fallback: string; colored?: boolean }) {
  const data = useStrokes(char);
  const g = useRef<SVGGElement>(null);
  const [box, setBox] = useState(VIEW);

  useLayoutEffect(() => {
    if (!data || !g.current) return;
    const b = g.current.getBBox();
    const size = Math.max(b.width, b.height, 36) + 14;
    setBox(`${b.x + b.width / 2 - size / 2} ${b.y + b.height / 2 - size / 2} ${size} ${size}`);
  }, [data, part]);

  if (data === null) return <span className="jp kv-piece-text">{fallback}</span>;
  return (
    <svg viewBox={box} className="kv-svg kv-piece" aria-label={fallback} role="img">
      <g ref={g} className="kv-ink">
        {data?.s.map((d, i) => data.c[i] === part && <path key={i} d={d} className={colored ? `kv-part-${part % 4}` : ''} />)}
      </g>
    </svg>
  );
}
