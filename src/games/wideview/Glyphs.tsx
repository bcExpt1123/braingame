import type { SymbolId } from './engine';

/** A center symbol at (x, y), size r. */
export function SymbolGlyph({ id, x = 0, y = 0, r = 6, className }: { id: SymbolId; x?: number; y?: number; r?: number; className?: string }) {
  const c = className ?? 'wv-symbol';
  switch (id) {
    case 'circle':
      return <circle className={c} cx={x} cy={y} r={r * 0.85} />;
    case 'square':
      return <rect className={c} x={x - r * 0.75} y={y - r * 0.75} width={r * 1.5} height={r * 1.5} />;
    case 'triangle':
      return <path className={c} d={`M${x} ${y - r} L${x + r} ${y + r * 0.75} L${x - r} ${y + r * 0.75} Z`} />;
    default:
      return <path className={c} d={`M${x} ${y - r} L${x + r} ${y} L${x} ${y + r} L${x - r} ${y} Z`} />;
  }
}

export function Star({ x, y, r = 5, className = 'wv-target' }: { x: number; y: number; r?: number; className?: string }) {
  const pts = Array.from({ length: 10 }, (_, i) => {
    const a = -Math.PI / 2 + (i * Math.PI) / 5;
    const rr = i % 2 === 0 ? r : r * 0.45;
    return `${(x + rr * Math.cos(a)).toFixed(2)},${(y + rr * Math.sin(a)).toFixed(2)}`;
  });
  return <polygon className={className} points={pts.join(' ')} />;
}

export function SymbolIcon({ id }: { id: SymbolId }) {
  return (
    <svg viewBox="-8 -8 16 16" width="34" height="34" aria-hidden>
      <SymbolGlyph id={id} r={6.5} />
    </svg>
  );
}
