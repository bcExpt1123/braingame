import type { ReactNode } from 'react';
import { cardText, type Card } from './engine';

/** Our own palette: the four colors of the deck. */
const COLORS = ['var(--n3)', 'var(--n2)', 'var(--n5)', 'var(--n1)'];

const STAR = (() => {
  const pts: string[] = [];
  for (let i = 0; i < 10; i++) {
    const r = i % 2 ? 19 : 44;
    const a = (Math.PI / 5) * i - Math.PI / 2;
    pts.push(`${(50 + r * Math.cos(a)).toFixed(1)},${(54 + r * Math.sin(a)).toFixed(1)}`);
  }
  return pts.join(' ');
})();

const SHAPES: ReactNode[] = [
  <polygon key="t" points="50,8 94,88 6,88" strokeLinejoin="round" />,
  <polygon key="s" points={STAR} />,
  <polygon key="c" points="35,8 65,8 65,35 92,35 92,65 65,65 65,92 35,92 35,65 8,65 8,35 35,35" />,
  <circle key="o" cx="50" cy="50" r="42" />,
];

/** A card face: 1–4 copies of its shape in its color. */
export function CardView({ card, className }: { card: Card; className?: string }) {
  return (
    <span className={`hr-card${className ? ` ${className}` : ''}`} role="img" aria-label={cardText(card)} data-count={card.count}>
      {Array.from({ length: card.count }, (_, i) => (
        <svg key={i} viewBox="0 0 100 100" aria-hidden style={{ fill: COLORS[card.color] }}>
          {SHAPES[card.shape]}
        </svg>
      ))}
    </span>
  );
}
