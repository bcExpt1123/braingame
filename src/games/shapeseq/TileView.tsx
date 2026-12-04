import { memo } from 'react';
import { COLORS, tileText, type ShapeId, type Tile } from './engine';

/** Unit outlines (radius 1, centred on 0,0; pointing up when not turned). Our own simple shapes. */
const regular = (n: number, r = 1, start = -Math.PI / 2) =>
  Array.from({ length: n }, (_, i) => `${(r * Math.cos(start + (i * 2 * Math.PI) / n)).toFixed(3)},${(r * Math.sin(start + (i * 2 * Math.PI) / n)).toFixed(3)}`).join(' ');
const STAR = Array.from({ length: 10 }, (_, i) => {
  const r = i % 2 ? 0.45 : 1;
  const a = -Math.PI / 2 + (i * Math.PI) / 5;
  return `${(r * Math.cos(a)).toFixed(3)},${(r * Math.sin(a)).toFixed(3)}`;
}).join(' ');
const POLYGONS: Partial<Record<ShapeId, string>> = {
  hexagon: regular(6, 1, 0),
  star: STAR,
  triangle: regular(3),
  arrow: '0,-1 0.72,-0.18 0.28,-0.18 0.28,1 -0.28,1 -0.28,-0.18 -0.72,-0.18',
  ell: '-0.75,-1 -0.15,-1 -0.15,0.4 0.75,0.4 0.75,1 -0.75,1',
};

/** Where the copies sit in the 100 × 100 tile, and how big a full-size copy is. */
const LAYOUT: Record<number, { r: number; at: [number, number][] }> = {
  1: { r: 38, at: [[50, 50]] },
  2: { r: 19, at: [[28, 50], [72, 50]] },
  3: { r: 17, at: [[50, 28], [27, 70], [73, 70]] },
  4: { r: 17, at: [[28, 28], [72, 28], [28, 72], [72, 72]] },
  5: { r: 15, at: [[25, 25], [75, 25], [50, 50], [25, 75], [75, 75]] },
};
const SIZE_SCALE = [0.55, 0.67, 0.78, 0.89, 1];

function Outline({ shape }: { shape: ShapeId }) {
  if (shape === 'circle') return <circle r={1} />;
  if (shape === 'square') return <rect x={-0.8} y={-0.8} width={1.6} height={1.6} rx={0.12} />;
  return <polygon points={POLYGONS[shape]} />;
}

export const TileView = memo(function TileView({ tile, label }: { tile: Tile; label?: boolean }) {
  const { r, at } = LAYOUT[tile.count] ?? LAYOUT[1];
  const scale = r * SIZE_SCALE[tile.size];
  return (
    <svg className="sh-tile" viewBox="0 0 100 100" role={label ? 'img' : undefined} aria-label={label ? tileText(tile) : undefined} aria-hidden={label ? undefined : true}>
      {at.map(([x, y], i) => (
        <g key={i} transform={`translate(${x} ${y}) rotate(${tile.rotation}) scale(${scale})`} fill={COLORS[tile.color].hex}>
          <Outline shape={tile.shape} />
        </g>
      ))}
    </svg>
  );
});
