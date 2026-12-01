import { memo, type CSSProperties } from 'react';
import type { Card as CardModel } from './engine';

interface Props {
  card: CardModel;
  index: number;
  /** Diagonal position (row + column), used to sweep the win light across the board. */
  diag: number;
  fontScale: number;
  /** Part of a wrong pair that is about to flip back. */
  wrong: boolean;
  onFlip: (index: number) => void;
}

export const Card = memo(function Card({ card, index, diag, fontScale, wrong, onFlip }: Props) {
  const style = { '--i': index, '--d': diag } as CSSProperties;
  if (card.value == null) return <div className="mem-card mem-blank" style={style} aria-hidden />;
  const up = card.state !== 'hidden';
  return (
    <button
      type="button"
      className={`mem-card${up ? ' is-up' : ''}${card.state === 'matched' ? ' is-matched' : ''}${wrong ? ' is-wrong' : ''}`}
      style={style}
      onClick={() => onFlip(index)}
      aria-label={up ? `Card ${index + 1}: ${card.value}` : `Card ${index + 1}, face down`}
      disabled={card.state === 'matched'}
    >
      <span className="mem-inner">
        <span className="mem-face mem-back" />
        <span className="mem-face mem-front" style={{ fontSize: `calc(var(--cell) * ${fontScale})` }}>
          {up ? card.value : ''}
        </span>
      </span>
    </button>
  );
});
