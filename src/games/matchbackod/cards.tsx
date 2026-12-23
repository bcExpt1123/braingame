import { FACES } from '../matchback/cards';

/** Card colors, kept apart from the pictures: any picture can come in any color. */
export const COLORS: readonly { name: string; value: string }[] = [
  { name: 'blue', value: 'var(--n1)' },
  { name: 'green', value: 'var(--n2)' },
  { name: 'red', value: 'var(--n3)' },
  { name: 'purple', value: 'var(--n4)' },
  { name: 'amber', value: 'var(--n5)' },
  { name: 'teal', value: 'var(--n6)' },
];

export interface CardFace {
  picture: number;
  color: number;
}

export const cardName = (c: CardFace) => `${COLORS[c.color].name} ${FACES[c.picture].name}`;

export function CardView({ card, className }: { card: CardFace; className?: string }) {
  return (
    <svg className={className} viewBox="0 0 100 100" role="img" aria-label={cardName(card)} style={{ fill: COLORS[card.color].value }}>
      {FACES[card.picture].shape}
    </svg>
  );
}
