import type { CSSProperties } from 'react';
import { allPorts, portKey, samePort, type Bumper, type Port, type Round, type RoundResult, type Side, type Summary } from './engine';

export type Phase = 'hold' | 'preview' | 'answer' | 'reveal' | 'done';

interface Props {
  round: Round;
  phase: Phase;
  result: RoundResult | null;
  roundNo: number;
  rounds: number;
  /** 1 → 0 while the bumpers show. */
  previewLeft: number;
  summary: Summary | null;
  onPick: (p: Port) => void;
  onNext: () => void;
}

const OUT_ARROW: Record<Side, string> = { top: '↑', right: '→', bottom: '↓', left: '←' };
const IN_ARROW: Record<Side, string> = { top: '↓', right: '←', bottom: '↑', left: '→' };

/** Grid position (1-based row / column in the (n+2)² grid) of a gate. */
function portPos(n: number, p: Port): { row: number; col: number } {
  switch (p.side) {
    case 'top':
      return { row: 1, col: p.index + 2 };
    case 'bottom':
      return { row: n + 2, col: p.index + 2 };
    case 'left':
      return { row: p.index + 2, col: 1 };
    case 'right':
      return { row: p.index + 2, col: n + 2 };
  }
}

function BumperMark({ b }: { b: Bumper }) {
  return (
    <svg viewBox="0 0 10 10" className="bp-bumper" aria-hidden>
      {b === '/' ? <line x1="1.5" y1="8.5" x2="8.5" y2="1.5" /> : <line x1="1.5" y1="1.5" x2="8.5" y2="8.5" />}
    </svg>
  );
}

export function Board({ round, phase, result, roundNo, rounds, previewLeft, summary, onPick, onNext }: Props) {
  const n = round.board.size;
  const showBumpers = phase === 'preview' || phase === 'reveal' || phase === 'done';
  const showEntry = phase === 'answer' || phase === 'reveal' || phase === 'done';
  const won = phase === 'done';
  // Path through gate and cell centres, in grid units.
  const ep = portPos(n, round.entry);
  const xp = portPos(n, round.trace.exit);
  const pts = [
    [ep.col - 0.5, ep.row - 0.5],
    ...round.trace.cells.map(({ r, c }) => [c + 1.5, r + 1.5]),
    [xp.col - 0.5, xp.row - 0.5],
  ];
  // Only the corners of the path (where it bounces) need points; straight runs are drawn the same.
  const bounceSet = new Set(round.trace.bounces.map(({ r, c }) => r * n + c));
  const corners = [pts[0], ...round.trace.cells.filter(({ r, c }) => bounceSet.has(r * n + c)).map(({ r, c }) => [c + 1.5, r + 1.5]), pts[pts.length - 1]];

  let message = '';
  if (phase === 'hold') message = 'Press Start: the bumpers show for a moment, then hide.';
  else if (phase === 'preview') message = 'Remember the bumpers…';
  else if (phase === 'answer') message = 'Where will the ball leave the board? Tap that gate.';
  else if (phase === 'reveal' && result) message = result.correct ? `Right! ${round.trace.bounces.length} bounce${round.trace.bounces.length === 1 ? '' : 's'}.` : 'Not that one: here is the real path.';

  return (
    <div className={`bp-board${won ? ' is-won' : ''}`}>
      <div className="bp-top">
        <span className="bp-chip">
          Round {Math.min(roundNo, rounds)}/{rounds}
        </span>
        <span className="bp-look" aria-hidden>
          <span style={{ '--p': phase === 'preview' ? previewLeft : 0 } as CSSProperties} />
        </span>
      </div>
      <div className="bp-grid" style={{ '--n': n + 2 } as CSSProperties}>
        {Array.from({ length: n * n }, (_, i) => {
          const r = Math.floor(i / n);
          const c = i % n;
          const b = round.board.cells[i];
          const hit = phase !== 'preview' && showBumpers && bounceSet.has(i);
          return (
            <div key={i} className={`bp-cell${hit ? ' is-hit' : ''}`} style={{ gridRow: r + 2, gridColumn: c + 2 }}>
              {showBumpers && b && <BumperMark b={b} />}
            </div>
          );
        })}
        {allPorts(n).map((p) => {
          const pos = portPos(n, p);
          const isEntry = showEntry && samePort(p, round.entry);
          const isExit = (phase === 'reveal' || won) && samePort(p, round.trace.exit);
          const isPicked = !!result && (phase === 'reveal' || won) && samePort(p, result.answer);
          const cls = ['bp-port', isEntry && 'is-entry', isExit && 'is-exit', isPicked && !result?.correct && 'is-wrong'].filter(Boolean).join(' ');
          return (
            <button
              key={portKey(p)}
              type="button"
              className={cls}
              style={{ gridRow: pos.row, gridColumn: pos.col }}
              disabled={phase !== 'answer' || isEntry}
              aria-label={isEntry ? `Ball starts here, ${p.side} ${p.index + 1}` : `Gate ${p.side} ${p.index + 1}`}
              onClick={() => onPick(p)}
            >
              <span aria-hidden>{isEntry ? IN_ARROW[p.side] : OUT_ARROW[p.side]}</span>
              {isEntry && <span className="bp-ball" aria-hidden />}
            </button>
          );
        })}
        {(phase === 'reveal' || won) && (
          <svg className="bp-path" viewBox={`0 0 ${n + 2} ${n + 2}`} aria-hidden key={`path${roundNo}`}>
            <polyline points={corners.map((p) => p.join(',')).join(' ')} pathLength={1} />
            <circle cx={corners[corners.length - 1][0]} cy={corners[corners.length - 1][1]} r={0.18} />
          </svg>
        )}
      </div>
      <div className="bp-status" aria-live="polite">
        {!won && message}
      </div>
      {phase === 'reveal' && (
        <button type="button" className="btn primary bp-next" onClick={onNext} autoFocus>
          {roundNo >= rounds ? 'See results' : 'Next board'} <span className="bp-key">(Enter)</span>
        </button>
      )}
      {won && summary && (
        <div className="bp-done">
          <strong>Done!</strong>
          <span className="small">
            {summary.correct} of {summary.rounds} exits right · {summary.points} points before the look multiplier
          </span>
          <ul>
            {summary.byBounces.map((g, i) => (
              <li key={g.label} style={{ '--i': i } as CSSProperties}>
                <span className="muted small">{g.label} bounce{g.label === '1' ? '' : 's'}</span>
                <strong>
                  {g.right}/{g.total}
                </strong>
              </li>
            ))}
          </ul>
        </div>
      )}
      <p className="bp-hint muted small">Bumpers turn the ball 90°. Tap the gate where it leaves; the real path is shown after each answer.</p>
    </div>
  );
}
