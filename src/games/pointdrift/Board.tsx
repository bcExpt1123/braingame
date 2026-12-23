import type { CSSProperties } from 'react';
import { ANGLE, leafAt, type Answer, type Dir, type PointDriftSummary, type Trial } from './engine';

const ARROW: Record<Dir, string> = { left: '←', right: '→', up: '↑', down: '↓' };
export const TASK_COLOR = { point: '#e58a1f', move: '#2f9e5a' } as const;

interface Props {
  trial: Trial | null;
  elapsedMs: number;
  speed: number;
  n: number;
  trials: number;
  feedback: Answer | null;
  playing: boolean;
  started: boolean;
  answers: readonly Answer[];
  summary: PointDriftSummary | null;
  onAnswer: (d: Dir) => void;
}

function LeafGlyph({ x, y, angle, color }: { x: number; y: number; angle: number; color: string }) {
  return (
    <g transform={`translate(${x} ${y}) rotate(${angle})`}>
      {/* Round at the stem, sharp at the tip: the tip is where the leaf points. */}
      <path d="M-9 0 L-5.5 0" stroke={color} strokeWidth="1" strokeLinecap="round" />
      <path d="M7.5 0 C3.5 -1.6 -0.5 -5 -3.8 -4 C-6.6 -3 -6.6 3 -3.8 4 C-0.5 5 3.5 1.6 7.5 0 Z" fill={color} stroke="rgb(0 0 0 / .25)" strokeWidth=".4" />
      <path d="M-5.5 0 L6 0" stroke="rgb(0 0 0 / .3)" strokeWidth=".5" />
    </g>
  );
}

export function Board({ trial, elapsedMs, speed, n, trials, feedback, playing, started, answers, summary, onAnswer }: Props) {
  const won = summary != null;
  const color = trial ? TASK_COLOR[trial.task] : '#999';
  return (
    <div className={`pd-board${won ? ' is-won' : ''}`}>
      <div className="pd-top">
        <span className="pd-chip">Trial {Math.min(n, trials)} / {trials}</span>
        {trial && !won ? (
          <span className="pd-chip pd-task" style={{ '--c': color } as CSSProperties}>
            {trial.task === 'point' ? 'Where they point' : 'Where they move'}
          </span>
        ) : (
          <span className="pd-chip">{answers.filter((a) => a.result === 'correct').length} right</span>
        )}
      </div>
      <div className={`pd-field${feedback ? (feedback.result === 'correct' ? ' is-right' : ' is-wrong') : ''}`}>
        <svg viewBox="0 0 100 100" role="img" aria-label={trial ? `Leaves, ${trial.task === 'point' ? 'orange' : 'green'}` : 'Field'}>
          {trial &&
            !feedback &&
            trial.leaves.map((leaf, i) => {
              const p = leafAt(leaf, trial.move, elapsedMs, speed);
              return <LeafGlyph key={i} x={p.x * 100} y={p.y * 100} angle={ANGLE[trial.point]} color={color} />;
            })}
          {feedback && trial && (
            <text x="50" y="56" className="pd-fb">
              {feedback.result === 'correct' ? '✓' : feedback.result === 'miss' ? 'Too slow' : `✗ ${ARROW[feedback.answer]}`}
            </text>
          )}
        </svg>
        {!started && (
          <div className="pd-legend">
            <span style={{ '--c': TASK_COLOR.point } as CSSProperties}>Orange: where the leaves <strong>point</strong></span>
            <span style={{ '--c': TASK_COLOR.move } as CSSProperties}>Green: where the leaves <strong>move</strong></span>
          </div>
        )}
        {won && summary && (
          <div className="pd-legend">
            <span>
              {summary.correct} / {summary.trials} right · switch cost {summary.switchCostMs} ms
            </span>
          </div>
        )}
      </div>
      <div className="pd-pad" role="group" aria-label="Direction">
        {(['up', 'left', 'right', 'down'] as Dir[]).map((d) => (
          <button
            key={d}
            type="button"
            className={`pd-key pd-${d}`}
            disabled={!playing || !trial || feedback != null}
            aria-label={d}
            onPointerDown={(e) => {
              if (e.button !== 0) return;
              e.preventDefault();
              onAnswer(d);
            }}
          >
            {ARROW[d]}
          </button>
        ))}
      </div>
      <div className="pd-strip" aria-hidden>
        {answers.map((a, i) => (
          <span key={i} className={`is-${a.result}${a.switched ? ' is-switch' : ''}`} style={{ '--i': i } as CSSProperties} />
        ))}
      </div>
      <p className="pd-hint muted small">Arrow keys or W A S D. Orange: answer where they point. Green: answer where they move.</p>
    </div>
  );
}
