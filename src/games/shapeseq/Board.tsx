import type { CSSProperties } from 'react';
import { currentPuzzle, ruleText, type Puzzle, type ShapeSeqState } from './engine';
import { TileView } from './TileView';

/** The puzzle just answered, kept on screen with its rules until the next one. */
export interface LastResult {
  puzzle: Puzzle;
  /** Option picked, or null when time ran out. */
  choice: number | null;
  correct: boolean;
  key: number;
}

interface Props {
  state: ShapeSeqState;
  last: LastResult | null;
  /** False before Start: the first puzzle stays hidden. */
  started: boolean;
  won: boolean;
  /** Share of the time limit left (1 → 0), or null without a limit. */
  timeLeft: number | null;
  onPick: (choice: number) => void;
}

export function Board({ state, last, started, won, timeLeft, onPick }: Props) {
  const puzzle = last?.puzzle ?? currentPuzzle(state);
  const n = state.answers.length + (last ? 0 : 1);
  const total = state.puzzles.length;
  const show = started && puzzle;
  return (
    <div className={`sh-board${won ? ' is-won' : ''}`}>
      <div className="sh-top">
        <span className="qm-chip">{won ? 'Done' : `Puzzle ${Math.min(n, total)}/${total}`}</span>
        <div className="sh-progress" aria-hidden>
          <span style={{ '--p': timeLeft ?? (n - 1) / total } as CSSProperties} className={timeLeft != null && timeLeft < 0.3 ? 'is-low' : undefined} />
        </div>
      </div>
      <div className={`sh-stage${last && !won ? (last.correct ? ' flash-hit' : ' flash-miss') : ''}`} key={last?.key ?? `p${n}`}>
        {won ? (
          <span className="sh-done">Done!</span>
        ) : show ? (
          <div className="sh-row" role="group" aria-label="Sequence">
            {puzzle.terms.map((t, i) => (
              <span key={i} className="sh-cell" style={{ '--i': i } as CSSProperties}>
                <TileView tile={t} label />
              </span>
            ))}
            <span className={`sh-cell sh-next${last ? ' is-filled' : ''}`} style={{ '--i': puzzle.terms.length } as CSSProperties}>
              {last ? <TileView tile={puzzle.answer} label /> : <span className="sh-q">?</span>}
            </span>
          </div>
        ) : (
          <span className="sh-ready">READY</span>
        )}
      </div>
      <p className={`sh-last${last ? (last.correct ? ' is-ok' : ' is-bad') : ''}`} aria-live="polite">
        {last
          ? `${last.correct ? '✓ Right' : last.choice === null ? '⏱ Out of time' : '✗ Not that one'}: ${ruleText(last.puzzle)}`
          : started
            ? 'Which shape comes next?'
            : 'Find the rule, then pick the next shape.'}
      </p>
      <div className="sh-options" role="group" aria-label="Choices">
        {(show ? puzzle.options : Array.from({ length: 4 }, () => null)).map((o, i) => {
          const cls = ['sh-option'];
          if (last && puzzle && i === puzzle.answerIndex) cls.push('is-answer');
          if (last && i === last.choice && !last.correct) cls.push('is-wrong');
          return (
            <button
              key={`${n}-${i}`}
              type="button"
              className={cls.join(' ')}
              style={{ '--i': i } as CSSProperties}
              disabled={!show || last != null || won}
              aria-label={`Choice ${i + 1}`}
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
              <span className="sh-key" aria-hidden>
                {i + 1}
              </span>
              {o ? <TileView tile={o} label /> : null}
            </button>
          );
        })}
      </div>
    </div>
  );
}
