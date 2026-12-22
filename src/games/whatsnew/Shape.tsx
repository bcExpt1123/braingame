import type { ReactNode } from 'react';
import type { Shape } from './engine';

/** Points of a regular polygon or star around (50, 50). */
function poly(n: number, r: number, inner?: number, turn = -90): string {
  const pts: string[] = [];
  const count = inner ? n * 2 : n;
  for (let i = 0; i < count; i++) {
    const rad = inner && i % 2 ? inner : r;
    const a = ((turn + (360 / count) * i) * Math.PI) / 180;
    pts.push(`${(50 + rad * Math.cos(a)).toFixed(1)},${(50 + rad * Math.sin(a)).toFixed(1)}`);
  }
  return pts.join(' ');
}

const PATHS: Record<Shape, (fill: string) => ReactNode> = {
  circle: (f) => <circle cx={50} cy={50} r={36} fill={f} />,
  square: (f) => <rect x={16} y={16} width={68} height={68} rx={8} fill={f} />,
  triangle: (f) => <polygon points={poly(3, 42)} transform="translate(0 6)" fill={f} />,
  star: (f) => <polygon points={poly(5, 42, 18)} fill={f} />,
  diamond: (f) => <polygon points="50,8 88,50 50,92 12,50" fill={f} />,
  hexagon: (f) => <polygon points={poly(6, 40, undefined, 0)} fill={f} />,
  heart: (f) => <path d="M50 86 C20 64 10 46 18 30 C26 15 44 16 50 30 C56 16 74 15 82 30 C90 46 80 64 50 86 Z" fill={f} />,
  cross: (f) => <path d="M38 14 H62 V38 H86 V62 H62 V86 H38 V62 H14 V38 H38 Z" fill={f} />,
};

export function ShapeIcon({ shape, color }: { shape: Shape; color: string }) {
  return (
    <svg viewBox="0 0 100 100" className="wn-shape" aria-hidden>
      {PATHS[shape](color)}
    </svg>
  );
}
