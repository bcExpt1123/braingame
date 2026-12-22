import type { ReactNode } from 'react';
import { colorHex, type Item, type Shape } from './engine';

function poly(n: number, r: number, inner?: number, turn = -90): string {
  const count = inner ? n * 2 : n;
  return Array.from({ length: count }, (_, i) => {
    const rad = inner && i % 2 ? inner : r;
    const a = ((turn + (360 / count) * i) * Math.PI) / 180;
    return `${(50 + rad * Math.cos(a)).toFixed(1)},${(50 + rad * Math.sin(a)).toFixed(1)}`;
  }).join(' ');
}

const PATHS: Record<Shape, ReactNode> = {
  circle: <circle cx={50} cy={50} r={38} />,
  square: <rect x={15} y={15} width={70} height={70} rx={8} />,
  triangle: <polygon points={poly(3, 44)} transform="translate(0 7)" strokeLinejoin="round" />,
  diamond: <polygon points="50,6 90,50 50,94 10,50" />,
  hexagon: <polygon points={poly(6, 42, undefined, 0)} />,
  star: <polygon points={poly(5, 44, 19)} strokeLinejoin="round" />,
};

export function ItemShape({ item, className }: { item: Item; className?: string }) {
  return (
    <svg viewBox="0 0 100 100" className={`ht-shape${className ? ` ${className}` : ''}`} fill={colorHex(item.color)} aria-hidden>
      {PATHS[item.shape]}
    </svg>
  );
}
