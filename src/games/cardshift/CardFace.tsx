import type { ReactNode } from 'react';
import { cardText, type Card } from './engine';

/** Our own palette for the four card colors. */
const COLORS = ['var(--n1)', 'var(--n5)', 'var(--n2)', 'var(--n4)'];

const SHAPES: ReactNode[] = [
  <circle key="c" cx="50" cy="50" r="40" />,
  <rect key="s" x="13" y="13" width="74" height="74" rx="8" />,
  <polygon key="t" points="50,10 92,86 8,86" strokeLinejoin="round" />,
  <polygon key="d" points="50,6 92,50 50,94 8,50" />,
];

/** A card face: 1–4 copies of its shape in its color. */
export function CardFace({ card, className }: { card: Card; className?: string }) {
  return (
    <span className={`cs-card${className ? ` ${className}` : ''}`} role="img" aria-label={cardText(card)} data-count={card.count}>
      {Array.from({ length: card.count }, (_, i) => (
        <svg key={i} viewBox="0 0 100 100" aria-hidden style={{ fill: COLORS[card.color] }}>
          {SHAPES[card.shape]}
        </svg>
      ))}
    </span>
  );
}
