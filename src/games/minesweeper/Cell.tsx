import { memo, useRef, type CSSProperties } from 'react';
import type { Cell as CellModel } from './engine';

interface Props {
  cell: CellModel;
  index: number;
  /** Game lost: show unflagged mines and mark wrong flags. */
  revealAll: boolean;
  exploded: boolean;
  /** Animation delay (ms) for the reveal ripple. */
  delay?: number;
  /** Diagonal position (row + column), used to sweep the win light across the board. */
  diag: number;
  onReveal: (index: number) => void;
  onFlag: (index: number) => void;
}

const LONG_PRESS_MS = 420;

export const Cell = memo(function Cell({ cell, index, revealAll, exploded, delay, diag, onReveal, onFlag }: Props) {
  const pressTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const longPressed = useRef(false);
  const lastPointer = useRef<string>('mouse');

  const clearPress = () => {
    if (pressTimer.current) clearTimeout(pressTimer.current);
    pressTimer.current = null;
  };

  let content = '';
  let cls = 'ms-cell';
  if (cell.state === 'revealed') {
    cls += ' revealed';
    if (cell.mine) {
      content = '✹';
      cls += exploded ? ' exploded' : ' mine';
    } else if (cell.adj > 0) {
      content = String(cell.adj);
      cls += ` n${cell.adj}`;
    }
  } else if (cell.state === 'flagged') {
    content = '⚑';
    cls += ' flagged';
    if (revealAll && !cell.mine) {
      content = '✕';
      cls += ' wrong-flag';
    }
  } else if (revealAll && cell.mine) {
    content = '✹';
    cls += ' revealed mine';
  }

  return (
    <button
      type="button"
      className={cls}
      style={{ '--d': diag, ...(delay != null && { '--delay': `${delay}ms` }) } as CSSProperties}
      aria-label={`Cell ${index + 1}${content ? `: ${content}` : ''}`}
      onPointerDown={(e) => {
        lastPointer.current = e.pointerType;
        longPressed.current = false;
        if (e.pointerType !== 'mouse') {
          pressTimer.current = setTimeout(() => {
            longPressed.current = true;
            onFlag(index);
            navigator.vibrate?.(20);
          }, LONG_PRESS_MS);
        }
      }}
      onPointerUp={clearPress}
      onPointerLeave={clearPress}
      onPointerCancel={clearPress}
      onClick={() => {
        if (longPressed.current) {
          longPressed.current = false;
          return;
        }
        onReveal(index);
      }}
      onContextMenu={(e) => {
        e.preventDefault();
        if (lastPointer.current === 'mouse') onFlag(index);
      }}
    >
      {content}
    </button>
  );
});
