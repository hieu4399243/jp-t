/**
 * Bản đồ hành trình trên trang chủ: hòn đảo kiểu Nhật, con đường đi từ cổng torii (N5)
 * qua làng, ruộng, chùa tháp, lên đỉnh Phú Sĩ (N1). Vẽ hoàn toàn bằng SVG, không dùng ảnh ngoài.
 * Các trạm (nút bấm) nằm ở lớp HTML phía trên, đặt theo toạ độ `spots`.
 */

export const MAP = { w: 1000, h: 560 };

/** Vị trí các trạm Cơ bản, N5 → N1 trên bản đồ (đơn vị của viewBox). */
export const spots = [
  { x: 150, y: 440 },
  { x: 300, y: 418 },
  { x: 450, y: 352 },
  { x: 590, y: 350 },
  { x: 712, y: 358 },
  { x: 850, y: 124 },
];

const ISLAND =
  'M 60 470 C 30 400, 50 330, 110 300 C 150 280, 130 220, 180 190 C 240 150, 300 170, 350 130 C 410 80, 500 60, 580 80 C 650 95, 690 60, 760 50 C 850 38, 940 70, 960 140 C 985 210, 950 260, 970 320 C 990 400, 940 470, 870 490 C 800 510, 760 480, 690 500 C 610 522, 560 540, 480 520 C 400 500, 360 530, 280 520 C 200 512, 90 530, 60 470 Z';

const ISLET = 'M 40 112 C 38 84, 104 70, 128 94 C 150 118, 104 142, 72 136 C 52 132, 41 126, 40 112 Z';

/** Đường đi qua đúng các điểm trong `spots`. */
const ROAD =
  'M 70 495 C 100 478, 118 450, 150 440 C 200 424, 250 432, 300 418 C 360 402, 390 360, 450 352 C 500 346, 540 360, 590 350 C 640 340, 670 372, 712 358 C 790 336, 902 302, 882 252 C 864 212, 792 222, 812 182 C 826 154, 842 140, 850 124';

function Pine({ x, y, s = 1 }: { x: number; y: number; s?: number }) {
  return (
    <g transform={`translate(${x} ${y}) scale(${s})`}>
      <ellipse cx="0" cy="1" rx="11" ry="3.5" fill="#000" opacity="0.12" />
      <rect x="-2" y="-8" width="4" height="9" rx="1" fill="#7a5a3a" />
      <polygon points="-13,-5 0,-30 13,-5" fill="#3f7a45" />
      <polygon points="-10,-15 0,-38 10,-15" fill="#4f8f52" />
      <polygon points="-3,-30 0,-38 3,-30" fill="#6aa866" />
    </g>
  );
}

function Sakura({ x, y, s = 1 }: { x: number; y: number; s?: number }) {
  return (
    <g transform={`translate(${x} ${y}) scale(${s})`}>
      <ellipse cx="0" cy="1" rx="13" ry="4" fill="#000" opacity="0.12" />
      <path d="M -2 1 L -1.5 -13 L 1.5 -13 L 2 1 Z" fill="#7a4b3a" />
      <circle cx="-8" cy="-18" r="9" fill="#ef9db5" />
      <circle cx="8" cy="-19" r="10" fill="#f4b3c6" />
      <circle cx="0" cy="-27" r="10" fill="#f8c6d4" />
      <circle cx="-3" cy="-29" r="3.5" fill="#fff" opacity="0.55" />
    </g>
  );
}

function House({ x, y }: { x: number; y: number }) {
  return (
    <g transform={`translate(${x} ${y})`}>
      <ellipse cx="0" cy="1" rx="15" ry="4" fill="#000" opacity="0.12" />
      <rect x="-10" y="-13" width="20" height="13" fill="#f7f1e3" stroke="#d8ccb0" />
      <rect x="-3" y="-8" width="6" height="8" fill="#8a6a4a" />
      <path d="M -16 -12 Q 0 -27 16 -12 Z" fill="#4d4a5c" />
      <path d="M -16 -12 Q 0 -19 16 -12" fill="none" stroke="#6b6880" strokeWidth="1.5" />
    </g>
  );
}

function Torii({ x, y }: { x: number; y: number }) {
  return (
    <g transform={`translate(${x} ${y})`}>
      <ellipse cx="0" cy="1" rx="24" ry="5" fill="#000" opacity="0.14" />
      <rect x="-16" y="-38" width="5" height="39" fill="#c8402f" />
      <rect x="11" y="-38" width="5" height="39" fill="#c8402f" />
      <rect x="-20" y="-30" width="40" height="4" fill="#c8402f" />
      <rect x="-1.5" y="-36" width="3" height="6" fill="#c8402f" />
      <rect x="-22" y="-38" width="44" height="3.5" fill="#c8402f" />
      <path d="M -27 -40 Q 0 -46 27 -40 L 27 -37 Q 0 -42 -27 -37 Z" fill="#2c2a33" />
    </g>
  );
}

function Pagoda({ x, y }: { x: number; y: number }) {
  const tiers = [0, 1, 2];
  return (
    <g transform={`translate(${x} ${y})`}>
      <ellipse cx="0" cy="1" rx="20" ry="5" fill="#000" opacity="0.14" />
      {tiers.map((i) => {
        const w = 18 - i * 4;
        const top = -i * 17;
        const wide = w + 18;
        return (
          <g key={i}>
            <rect x={-w / 2} y={top - 11} width={w} height="11" fill="#d84a35" />
            <path
              d={`M ${-wide / 2} ${top - 11} Q 0 ${top - 18} ${wide / 2} ${top - 11} L ${w / 2 + 3} ${top - 16} L ${-(w / 2 + 3)} ${top - 16} Z`}
              fill="#3d3a46"
            />
          </g>
        );
      })}
      <rect x="-1" y="-64" width="2" height="15" fill="#d4a84b" />
      <circle cx="0" cy="-64" r="2" fill="#d4a84b" />
    </g>
  );
}

function Cloud({ x, y, s = 1, className }: { x: number; y: number; s?: number; className?: string }) {
  return (
    <g transform={`translate(${x} ${y}) scale(${s})`}>
      <g className={className}>
        <ellipse cx="0" cy="0" rx="36" ry="13" fill="#fff" opacity="0.92" />
        <ellipse cx="-14" cy="-7" rx="16" ry="12" fill="#fff" opacity="0.92" />
        <ellipse cx="10" cy="-11" rx="19" ry="15" fill="#fff" opacity="0.92" />
      </g>
    </g>
  );
}

export function JourneyMap() {
  return (
    <svg className="journey-map" viewBox={`0 0 ${MAP.w} ${MAP.h}`} aria-hidden="true" focusable="false">
      <defs>
        <linearGradient id="jm-sea" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#bfe3ea" />
          <stop offset="1" stopColor="#8fc7d6" />
        </linearGradient>
        <radialGradient id="jm-grass" cx="45%" cy="50%" r="65%">
          <stop offset="0" stopColor="#d3ebab" />
          <stop offset="0.6" stopColor="#acd486" />
          <stop offset="1" stopColor="#90c06e" />
        </radialGradient>
        <linearGradient id="jm-fuji" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#5f74a3" />
          <stop offset="0.65" stopColor="#8ea4c8" />
          <stop offset="1" stopColor="#a6c79b" />
        </linearGradient>
        <radialGradient id="jm-hill" cx="40%" cy="30%" r="75%">
          <stop offset="0" stopColor="#b5dc8f" />
          <stop offset="1" stopColor="#7fb25f" />
        </radialGradient>
        <pattern id="jm-waves" width="48" height="24" patternUnits="userSpaceOnUse">
          <g fill="none" stroke="#fff" strokeOpacity="0.4" strokeWidth="1.3">
            <path d="M0 24 A24 24 0 0 1 48 24 M8 24 A16 16 0 0 1 40 24 M16 24 A8 8 0 0 1 32 24" />
            <path d="M-24 12 A24 24 0 0 1 24 12 M-16 12 A16 16 0 0 1 16 12 M-8 12 A8 8 0 0 1 8 12" />
            <path d="M24 12 A24 24 0 0 1 72 12 M32 12 A16 16 0 0 1 64 12 M40 12 A8 8 0 0 1 56 12" />
          </g>
        </pattern>
        <path id="jm-island" d={ISLAND} />
        <path id="jm-islet" d={ISLET} />
      </defs>

      {/* Biển */}
      <rect width={MAP.w} height={MAP.h} fill="url(#jm-sea)" />
      <rect className="jm-waves" x="-48" width={MAP.w + 96} height={MAP.h} fill="url(#jm-waves)" />

      {/* Đảo: viền bọt sóng, bờ đất (độ dày), bãi cát, cỏ */}
      {['#jm-island', '#jm-islet'].map((id) => (
        <g key={id}>
          <use href={id} fill="none" stroke="#fff" strokeOpacity="0.55" strokeWidth="26" strokeLinejoin="round" />
          <use href={id} transform="translate(0 12)" fill="#b98f57" />
          <use href={id} fill="none" stroke="#f1e1b5" strokeWidth="12" strokeLinejoin="round" />
          <use href={id} fill="url(#jm-grass)" />
        </g>
      ))}

      {/* Đồi, hồ, ruộng */}
      <ellipse cx="430" cy="246" rx="84" ry="38" fill="url(#jm-hill)" />
      <ellipse cx="625" cy="178" rx="96" ry="42" fill="url(#jm-hill)" />
      <ellipse cx="160" cy="262" rx="58" ry="26" fill="url(#jm-hill)" opacity="0.8" />
      <ellipse cx="262" cy="258" rx="60" ry="26" fill="#8ec9d8" stroke="#eaf6f3" strokeWidth="4" />
      <ellipse cx="250" cy="252" rx="24" ry="7" fill="#fff" opacity="0.35" />
      <g transform="translate(364 452) rotate(-5)">
        {[0, 1].map((r) =>
          [0, 1, 2].map((c) => (
            <g key={`${r}-${c}`} transform={`translate(${c * 50} ${r * 24})`}>
              <rect width="46" height="20" rx="2" fill="#b9dc92" stroke="#94c06e" strokeWidth="1.5" />
              <path d="M 4 6 H 42 M 4 10 H 42 M 4 14 H 42" stroke="#9fcb7a" strokeWidth="1.2" />
            </g>
          )),
        )}
      </g>

      {/* Núi Phú Sĩ ở đích */}
      <path d="M 668 352 L 798 150 Q 850 80 902 150 L 976 352 Z" fill="url(#jm-fuji)" />
      <path d="M 850 115 Q 880 118 902 150 L 976 352 L 850 352 Z" fill="#1d2a48" opacity="0.14" />
      <path d="M 790 162 L 798 150 Q 850 80 902 150 L 908 166 L 892 176 L 878 160 L 862 181 L 846 162 L 830 179 L 814 163 L 800 173 Z" fill="#fff" />
      {/* Chân núi phủ cỏ cho mềm đường đáy */}
      <ellipse cx="822" cy="354" rx="168" ry="24" fill="url(#jm-hill)" />

      {/* Đường đi */}
      <g className="jm-road">
        <path d={ROAD} pathLength={1} fill="none" stroke="#c9a66b" strokeWidth="22" strokeLinecap="round" strokeLinejoin="round" />
        <path d={ROAD} pathLength={1} fill="none" stroke="#f7e9c6" strokeWidth="15" strokeLinecap="round" strokeLinejoin="round" />
      </g>
      <path className="jm-road-dash" d={ROAD} fill="none" stroke="#fff" strokeWidth="2.5" strokeDasharray="9 11" strokeLinecap="round" />

      {/* Cảnh vật */}
      <Torii x={86} y={490} />
      <House x={216} y={488} />
      <House x={248} y={478} />
      <House x={270} y={500} />
      <Pagoda x={378} y={300} />
      <Sakura x={214} y={372} />
      <Sakura x={240} y={386} s={0.9} />
      <Sakura x={318} y={262} s={0.8} />
      <Sakura x={540} y={410} />
      <Sakura x={568} y={424} s={0.9} />
      <Sakura x={520} y={432} s={0.85} />
      <Sakura x={652} y={430} s={0.85} />
      {(
        [
          [130, 352],
          [152, 368],
          [110, 372, 0.85],
          [200, 214, 0.9],
          [345, 200, 0.85],
          [368, 214],
          [540, 190, 0.85],
          [700, 140, 0.8],
          [770, 408],
          [796, 424, 0.9],
          [880, 398],
          [906, 414, 0.9],
          [932, 444, 0.85],
          [848, 458],
          [86, 116, 0.8],
        ] as [number, number, number?][]
      ).map(([x, y, s], i) => (
        <Pine key={i} x={x} y={y} s={s} />
      ))}

      {/* Bóng dưới chân các trạm */}
      {spots.map((p, i) => (
        <ellipse key={i} cx={p.x} cy={p.y + 2} rx="30" ry="9" fill="#2b1d0e" opacity="0.22" />
      ))}

      {/* Trang trí biển và trời */}
      <g transform="translate(252 84)">
        <g className="jm-boat">
          <path d="M -18 0 L 18 0 L 12 8 L -12 8 Z" fill="#8a5a3a" />
          <rect x="-1" y="-26" width="2" height="26" fill="#6b4a32" />
          <polygon points="2,-25 2,-3 17,-4" fill="#fff" />
        </g>
        <path d="M -26 12 Q -13 8 0 12 T 26 12" fill="none" stroke="#fff" strokeOpacity="0.7" strokeWidth="1.5" />
      </g>
      <circle className="jm-sun-glow" cx="930" cy="60" r="36" fill="#e2553f" opacity="0.15" />
      <circle cx="930" cy="60" r="24" fill="#e2553f" />
      <g fill="none" stroke="#4b5266" strokeWidth="1.8" strokeLinecap="round">
        <path d="M 690 78 q 6 -6 12 0 q 6 -6 12 0" />
        <path d="M 724 62 q 5 -5 10 0 q 5 -5 10 0" />
      </g>
      <g transform="translate(952 514)">
        <circle r="22" fill="#fffaf0" stroke="#c9b48a" strokeWidth="2" />
        <polygon points="0,-18 4,0 0,18 -4,0" fill="#4b5266" />
        <polygon points="-18,0 0,-4 18,0 0,4" fill="#9aa1b3" />
        <polygon points="0,-18 4,0 -4,0" fill="#c8402f" />
      </g>
      <g transform="translate(26 18)">
        <rect width="168" height="40" rx="8" fill="#fffaf0" stroke="#c9b48a" strokeWidth="2" />
        <text x="84" y="27" textAnchor="middle" className="journey-map-title">
          日本語の旅
        </text>
      </g>
      <Cloud x={560} y={58} className="jm-cloud" />
      <Cloud x={336} y={108} s={0.75} className="jm-cloud jm-cloud-slow" />
      <Cloud x={130} y={208} s={0.6} className="jm-cloud" />

      {/* Cánh hoa anh đào bay */}
      {(
        [
          [240, 300, 0],
          [420, 160, 2.5],
          [560, 360, 5],
          [130, 420, 7],
          [700, 240, 3.5],
          [330, 470, 9],
          [620, 120, 11],
          [480, 260, 6],
        ] as [number, number, number][]
      ).map(([x, y, d], i) => (
        <g key={i} transform={`translate(${x} ${y})`}>
          <ellipse className="jm-petal" rx="4.5" ry="2.6" fill="#f6a9c0" style={{ animationDelay: `${d}s` }} />
        </g>
      ))}

      {/* Khung bản đồ */}
      <rect
        x="8"
        y="8"
        width={MAP.w - 16}
        height={MAP.h - 16}
        rx="16"
        fill="none"
        stroke="#fff"
        strokeOpacity="0.7"
        strokeWidth="2"
        strokeDasharray="6 8"
      />
    </svg>
  );
}
