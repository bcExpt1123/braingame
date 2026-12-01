import type { CSSProperties } from 'react';
import { Card } from './Card';
import type { ConcentrationState } from './engine';

export function Board({ state, onFlip }: { state: ConcentrationState; onFlip: (index: number) => void }) {
  const longest = Math.max(...state.cards.map((c) => c.value?.length ?? 0));
  const fontScale = longest <= 1 ? 0.5 : longest === 2 ? 0.38 : 0.3;
  return (
    <div className={`mem-board${state.matches === state.totalPairs ? ' is-complete' : ''}`} style={{ '--n': state.size } as CSSProperties}>
      {state.cards.map((card, i) => (
        <Card
          key={card.id}
          card={card}
          index={i}
          // Diagonal position, so the win light sweeps from the top-left corner.
          diag={Math.floor(i / state.size) + (i % state.size)}
          fontScale={fontScale}
          wrong={state.locked && state.open.includes(i)}
          onFlip={onFlip}
        />
      ))}
    </div>
  );
}
