import type { CSSProperties, ReactElement } from 'react';
import { RANKS, SUITS, type Card } from './engine';

/** Suit shapes drawn on a 100 × 100 box. Our own four-color deck: each suit has its own color. */
const SUIT_SHAPES: Record<(typeof SUITS)[number], ReactElement> = {
  spades: (
    <path d="M50 6C80 30 95 45 95 60C95 74 84 82 72 82C62 82 55 77 52 70C53 80 57 88 64 94H36C43 88 47 80 48 70C45 77 38 82 28 82C16 82 5 74 5 60C5 45 20 30 50 6Z" />
  ),
  hearts: <path d="M50 90C20 66 5 50 5 32C5 17 16 7 30 7C40 7 47 13 50 21C53 13 60 7 70 7C84 7 95 17 95 32C95 50 80 66 50 90Z" />,
  diamonds: <path d="M50 4L86 50L50 96L14 50Z" />,
  clubs: (
    <g>
      <circle cx="50" cy="28" r="19" />
      <circle cx="27" cy="58" r="19" />
      <circle cx="73" cy="58" r="19" />
      <circle cx="50" cy="52" r="12" />
      <path d="M46 56C46 74 42 86 33 94H67C58 86 54 74 54 56Z" />
    </g>
  ),
};

export function SuitIcon({ suit, className }: { suit: number; className?: string }) {
  const name = SUITS[suit];
  return (
    <svg className={`cb-suit is-${name}${className ? ` ${className}` : ''}`} viewBox="0 0 100 100" aria-hidden>
      {SUIT_SHAPES[name]}
    </svg>
  );
}

/** A playing card face: rank and suit in two corners, a big suit in the middle. */
export function CardFace({ card, className, style }: { card: Card; className?: string; style?: CSSProperties }) {
  const suit = SUITS[card.suit];
  const rank = RANKS[card.rank];
  const corner = (
    <>
      <text x="13" y="27" textAnchor="middle" className="cb-rank">
        {rank}
      </text>
      <g transform="translate(5 32) scale(.16)">{SUIT_SHAPES[suit]}</g>
    </>
  );
  return (
    <svg className={`cb-card is-${suit}${className ? ` ${className}` : ''}`} style={style} viewBox="0 0 100 140" role="img" aria-label={`${rank} of ${suit}`}>
      <rect className="cb-card-bg" x="1.5" y="1.5" width="97" height="137" rx="10" />
      {corner}
      <g transform="rotate(180 50 70)">{corner}</g>
      <g transform="translate(25 45) scale(.5)">{SUIT_SHAPES[suit]}</g>
    </svg>
  );
}
