import type { ReactNode } from 'react';
import { colorHex, type Item, type Shape } from './engine';

function poly(n: number, r: number, inner?: number): string {
  const count = inner ? n * 2 : n;
  return Array.from({ length: count }, (_, i) => {
    const rad = inner && i % 2 ? inner : r;
    const a = ((-90 + (360 / count) * i) * Math.PI) / 180;
    return `${(rad * Math.cos(a)).toFixed(1)},${(rad * Math.sin(a)).toFixed(1)}`;
  }).join(' ');
}

/** Shapes drawn around (0, 0), about 40 units across. */
const BODIES: Record<Shape, ReactNode> = {
  circle: <circle r={18} />,
  square: <rect x={-16} y={-16} width={32} height={32} rx={4} />,
  triangle: <polygon points={poly(3, 21)} transform="translate(0 3)" />,
  star: <polygon points={poly(5, 21, 9)} />,
  diamond: <polygon points="0,-21 18,0 0,21 -18,0" />,
  heart: <path d="M0 17 C-14 8 -19 0 -16 -8 C-13 -15 -4 -15 0 -8 C4 -15 13 -15 16 -8 C19 0 14 8 0 17 Z" />,
};

export function ItemGlyph({ item, x = 0, y = 0 }: { item: Item; x?: number; y?: number }) {
  return (
    <g transform={`translate(${x} ${y})`} fill={colorHex(item.color)}>
      {BODIES[item.shape]}
    </g>
  );
}

/** One item in its own small SVG, for the question. */
export function ItemIcon({ item, className }: { item: Item; className?: string }) {
  return (
    <svg viewBox="-25 -25 50 50" className={className} aria-hidden>
      <ItemGlyph item={item} />
    </svg>
  );
}
