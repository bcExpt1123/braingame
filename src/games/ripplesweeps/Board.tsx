import type { CSSProperties, RefObject } from 'react';
import { dirs, PATTERNS, type Pattern, type RippleSweepsState, type TrialRecord } from './engine';
import { DirIcon, Preview } from './Preview';

export type Phase = 'idle' | 'hold' | 'ready' | 'stim1' | 'gap' | 'stim2' | 'answer' | 'feedback' | 'done';

interface Props {
  state: RippleSweepsState;
  phase: Phase;
  timeLeft: number;
  last: TrialRecord | null;
  canvasRef: RefObject<HTMLCanvasElement | null>;
  onAnswer: (p: Pattern) => void;
}

const SAY: Record<Pattern, string> = { 'out-out': 'Out, out', 'out-in': 'Out, in', 'in-out': 'In, out', 'in-in': 'In, in' };

export function Board({ state, phase, timeLeft, last, canvasRef, onAnswer }: Props) {
  const won = phase === 'done';
  const n = state.records.length;
  const index = phase === 'feedback' || won ? n - 1 : n;
  const fb = phase === 'feedback' || won ? last : null;
  return (
    <div className={`rs-board${won ? ' is-won' : ''}`}>
      <div className="qm-top">
        <span className="qm-chip">Trial {Math.min(Math.max(index, 0) + 1, state.settings.trials)}/{state.settings.trials}</span>
        <span className="qm-chip">{fb ? fb.durationMs : state.trial.durationMs} ms</span>
      </div>
      <div className="qm-timebar" aria-hidden>
        <span style={{ '--p': phase === 'answer' ? timeLeft : 0 } as CSSProperties} />
      </div>
      {phase === 'idle' ? (
        <div className="rs-tutorial">
          <Preview dir="out" contrast={state.settings.contrast} />
          <Preview dir="in" contrast={state.settings.contrast} />
        </div>
      ) : (
        <div className="rs-stage">
          <canvas ref={canvasRef} className="rs-canvas" role="img" aria-label="Ring patterns" />
        </div>
      )}
      <p className={`rs-status${fb && !won ? (fb.correct ? ' is-right' : ' is-wrong') : ''}`} aria-live="polite">
        {won
          ? `Done! Patterns ended at ${state.durationMs} ms`
          : fb
            ? fb.correct
              ? `✓ ${SAY[fb.pattern]} · +${fb.points}`
              : `${fb.given == null ? '⏱ Time ran out' : '✗ Not quite'} · it was ${SAY[fb.pattern].toLowerCase()}`
            : phase === 'answer'
              ? 'Which way did the two patterns move?'
              : phase === 'idle'
                ? 'Two ring patterns flash one after the other, each moving outward or inward. Pick the pattern you saw.'
                : 'Watch…'}
      </p>
      <div className="rs-answers">
        {PATTERNS.map((p, i) => {
          const cls = fb ? (p === fb.pattern ? ' is-right' : p === fb.given ? ' is-wrong' : ' is-dim') : '';
          const [a, b] = dirs(p);
          return (
            <button
              key={p}
              type="button"
              className={`rs-answer${cls}`}
              disabled={phase !== 'answer'}
              aria-label={`${SAY[p]} (key ${i + 1})`}
              onPointerDown={(e) => {
                e.preventDefault();
                onAnswer(p);
              }}
              onKeyDown={(e) => {
                if (e.key === 'Enter' || e.key === ' ') {
                  e.preventDefault();
                  onAnswer(p);
                }
              }}
            >
              <span className="rs-key">{i + 1}</span>
              <span className="rs-icons">
                <DirIcon dir={a} />
                <DirIcon dir={b} />
              </span>
            </button>
          );
        })}
      </div>
      <div className="rs-strip" aria-hidden>
        {Array.from({ length: state.settings.trials }, (_, i) => (
          <span key={i} className={state.records[i] ? (state.records[i].correct ? 'is-right' : 'is-wrong') : undefined} style={{ '--i': i } as CSSProperties} />
        ))}
      </div>
    </div>
  );
}
