import { memo, type CSSProperties } from 'react';
import type { Cell, PackItState, Puzzle, PuzzleRecord } from './engine';

export type Phase = 'show' | 'feedback' | 'done';

const U = 40;

interface Props {
  state: PackItState;
  phase: Phase;
  started: boolean;
  paused: boolean;
  won: boolean;
  timeLeft: number;
  last: PuzzleRecord | null;
  onPick: (i: number) => void;
}

function Suitcase({ puzzle, filled, won }: { puzzle: Puzzle; filled: boolean; won: boolean }) {
  const W = puzzle.cols * U;
  const H = puzzle.rows * U;
  return (
    <svg className="pk-case" viewBox={`-14 -40 ${W + 28} ${H + 54}`} role="img" aria-label="Suitcase with a gap">
      <rect className="pk-handle" x={W / 2 - 34} y={-34} width={68} height={30} rx={10} />
      <rect className="pk-shell" x={-10} y={-10} width={W + 20} height={H + 20} rx={14} />
      {puzzle.items.map((it, i) => (
        <g key={i} className={`pk-item c${it.color}`} style={{ '--i': i } as CSSProperties}>
          {it.cells.map(([x, y]) => (
            <rect key={`${x},${y}`} x={x * U + 3} y={y * U + 3} width={U - 6} height={U - 6} rx={7} />
          ))}
          {/* Bridges join squares of the same item, so each item reads as one block. */}
          {it.cells.flatMap(([x, y]) =>
            it.cells
              .filter(([a, b]) => (a === x + 1 && b === y) || (a === x && b === y + 1))
              .map(([a, b]) => <rect key={`${x},${y}-${a},${b}`} className="pk-bridge" x={a > x ? x * U + U - 8 : x * U + 3} y={b > y ? y * U + U - 8 : y * U + 3} width={a > x ? 16 : U - 6} height={b > y ? 16 : U - 6} />),
          )}
          {/* Fill the middle of any 2 × 2 square of one item. */}
          {it.cells
            .filter(([x, y]) => [[x + 1, y], [x, y + 1], [x + 1, y + 1]].every(([a, b]) => it.cells.some((c) => c[0] === a && c[1] === b)))
            .map(([x, y]) => (
              <rect key={`m${x},${y}`} x={x * U + U - 8} y={y * U + U - 8} width={16} height={16} />
            ))}
        </g>
      ))}
      <g className={`pk-gap${filled ? ' is-filled' : ''}${won ? ' is-won' : ''}`}>
        {puzzle.gap.map(([x, y]) => (
          <rect key={`${x},${y}`} x={x * U + 3} y={y * U + 3} width={U - 6} height={U - 6} rx={6} />
        ))}
      </g>
    </svg>
  );
}

export const Piece = memo(function Piece({ cells }: { cells: readonly Cell[] }) {
  const w = Math.max(...cells.map((c) => c[0])) + 1;
  const h = Math.max(...cells.map((c) => c[1])) + 1;
  const side = Math.max(w, h, 3);
  const ox = ((side - w) * U) / 2;
  const oy = ((side - h) * U) / 2;
  return (
    <svg className="pk-piece" viewBox={`-6 -6 ${side * U + 12} ${side * U + 12}`} aria-hidden>
      {cells.map(([x, y]) => (
        <rect key={`${x},${y}`} x={ox + x * U + 2} y={oy + y * U + 2} width={U - 4} height={U - 4} rx={6} />
      ))}
    </svg>
  );
});

export function Board({ state, phase, started, paused, won, timeLeft, last, onPick }: Props) {
  const n = state.records.length;
  // During feedback the puzzle shown is the one just answered.
  const index = phase === 'show' ? n : Math.max(0, n - 1);
  const puzzle = state.puzzles[Math.min(index, state.puzzles.length - 1)];
  const visible = started && !paused;
  const feedback = phase !== 'show' && last;
  return (
    <div className={`pk-board${won ? ' is-won' : ''}`}>
      <div className="qm-top">
        <span className="qm-chip">Puzzle {Math.min(index + 1, state.puzzles.length)}/{state.puzzles.length}</span>
        <span className="qm-chip">Right {state.records.filter((r) => r.correct).length}</span>
      </div>
      <div className="qm-timebar" aria-hidden>
        <span style={{ '--p': phase === 'show' && started ? timeLeft : 0 } as CSSProperties} />
      </div>
      {visible ? (
        <>
          <Suitcase puzzle={puzzle} filled={!!feedback} won={won} />
          <p className={`pk-status${won ? ' is-done' : feedback ? (last.correct ? ' is-right' : ' is-wrong') : ''}`} aria-live="polite">
            {won
              ? `All packed! ${state.records.filter((r) => r.correct).length} of ${state.puzzles.length} right`
              : feedback
                ? last.correct
                  ? `✓ It fits · +${last.points}`
                  : last.given == null
                    ? '⏱ Time ran out · this one fits'
                    : `✗ That one doesn't fit · ${last.points}`
                : `Which piece fills the gap? Pieces may be turned${state.settings.flips ? ' or flipped' : ''}.`}
          </p>
          <div className="pk-choices">
            {puzzle.choices.map((c, i) => {
              const cls = feedback ? (i === puzzle.answer ? ' is-answer' : i === last.given ? ' is-wrong' : ' is-dim') : '';
              return (
                <button
                  key={`${index}-${i}`}
                  type="button"
                  className={`pk-choice${cls}`}
                  disabled={phase !== 'show'}
                  aria-label={`Piece ${i + 1}`}
                  onPointerDown={(e) => {
                    e.preventDefault();
                    onPick(i);
                  }}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' || e.key === ' ') {
                      e.preventDefault();
                      onPick(i);
                    }
                  }}
                >
                  <span className="pk-key">{i + 1}</span>
                  <Piece cells={c} />
                </button>
              );
            })}
          </div>
        </>
      ) : (
        <div className="pk-idle muted">{started ? '' : 'Press Start. Pick the piece that fills the gap in the suitcase. Keys 1–4 pick too.'}</div>
      )}
      <div className="pk-strip" aria-hidden>
        {state.puzzles.map((_, i) => (
          <span key={i} className={state.records[i] ? (state.records[i].correct ? 'is-right' : 'is-wrong') : undefined} style={{ '--i': i } as CSSProperties} />
        ))}
      </div>
    </div>
  );
}
