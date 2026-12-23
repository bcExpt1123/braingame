import type { SymbolId } from './engine';

/** Card size in field units. */
export const CARD_W = 13;
export const CARD_H = 17;

const HEX = Array.from({ length: 6 }, (_, i) => {
  const a = (Math.PI / 3) * i;
  return `${(4.2 * Math.cos(a)).toFixed(2)},${(4.2 * Math.sin(a)).toFixed(2)}`;
}).join(' ');
const STAR = Array.from({ length: 10 }, (_, i) => {
  const a = -Math.PI / 2 + (i * Math.PI) / 5;
  const r = i % 2 ? 1.9 : 4.6;
  return `${(r * Math.cos(a)).toFixed(2)},${(r * Math.sin(a) + 0.4).toFixed(2)}`;
}).join(' ');

/** A symbol drawn around (0, 0), about 9 units across. */
export function SymbolGlyph({ id }: { id: SymbolId }) {
  switch (id) {
    case 'circle':
      return <circle className="ef-ink" r="4" />;
    case 'square':
      return <rect className="ef-ink" x="-3.6" y="-3.6" width="7.2" height="7.2" />;
    case 'triangle':
      return <path className="ef-ink" d="M0 -4.4L4.4 3.6L-4.4 3.6Z" />;
    case 'diamond':
      return <path className="ef-ink" d="M0 -4.6L3.6 0L0 4.6L-3.6 0Z" />;
    case 'star':
      return <polygon className="ef-ink" points={STAR} />;
    case 'cross':
      return <path className="ef-ink" d="M-1.4 -4.4H1.4V-1.4H4.4V1.4H1.4V4.4H-1.4V1.4H-4.4V-1.4H-1.4Z" />;
    case 'ring':
      return <circle className="ef-line" r="3.4" />;
    case 'hexagon':
      return <polygon className="ef-ink" points={HEX} />;
    default:
      return <path className="ef-line" d="M-4 -3H4M-4 0H4M-4 3H4" />;
  }
}

/** A white card at (x, y) with a symbol. */
export function CardFace({ x, y, id, className = '' }: { x: number; y: number; id: SymbolId; className?: string }) {
  return (
    <g className={`ef-card ${className}`} transform={`translate(${x} ${y})`}>
      <rect className="ef-face" x={-CARD_W / 2} y={-CARD_H / 2} width={CARD_W} height={CARD_H} rx="1.8" />
      <SymbolGlyph id={id} />
    </g>
  );
}
