import type { CSSProperties } from 'react';
import { dirs, PATTERNS, type Dir, type Pattern, type PitchSweepsState, type TrialRecord } from './engine';

export type Phase = 'idle' | 'hold' | 'ready' | 'play' | 'answer' | 'feedback' | 'done';

interface Props {
  state: PitchSweepsState;
  phase: Phase;
  timeLeft: number;
  last: TrialRecord | null;
  soundOk: boolean;
  onAnswer: (p: Pattern) => void;
  onTest: () => void;
}

function Arrow({ dir }: { dir: Dir }) {
  return (
    <svg viewBox="0 0 40 40" className="ps-arrow" aria-hidden>
      {dir === 'up' ? <path d="M6 32 L30 10 M18 9 H31 V22" /> : <path d="M6 8 L30 30 M31 18 V31 H18" />}
    </svg>
  );
}

const LABEL: Record<Pattern, string> = { 'up-up': 'Up, up', 'up-down': 'Up, down', 'down-up': 'Down, up', 'down-down': 'Down, down' };

export function Board({ state, phase, timeLeft, last, soundOk, onAnswer, onTest }: Props) {
  const won = phase === 'done';
  const n = state.records.length;
  const index = phase === 'feedback' || won ? n - 1 : n;
  const fb = phase === 'feedback' || won ? last : null;
  return (
    <div className={`ps-board${won ? ' is-won' : ''}`}>
      <div className="qm-top">
        <span className="qm-chip">Trial {Math.min(Math.max(index, 0) + 1, state.settings.trials)}/{state.settings.trials}</span>
        <span className="qm-chip">Sweeps {fb ? fb.sweepMs : state.trial.sweepMs} ms</span>
      </div>
      <div className="qm-timebar" aria-hidden>
        <span style={{ '--p': phase === 'answer' ? timeLeft : 0 } as CSSProperties} />
      </div>
      {phase === 'idle' && (
        <div className="ps-sound">
          <span aria-hidden>🔊</span>
          <span>
            <strong>Turn your sound on.</strong> You'll hear two quick sweeps.
          </span>
          <button type="button" className="btn small" onClick={onTest}>
            Test sound
          </button>
          {!soundOk && <span className="ps-warn">Sound isn't available in this browser.</span>}
        </div>
      )}
      <div className={`ps-speaker${phase === 'play' ? ' is-playing' : ''}`} aria-hidden>
        <span className="ps-wave" />
        <span className="ps-wave" />
        <span className="ps-core">{phase === 'play' ? '♪' : phase === 'ready' ? '…' : won ? '✓' : '?'}</span>
      </div>
      <p className={`ps-status${fb && !won ? (fb.correct ? ' is-right' : ' is-wrong') : ''}`} aria-live="polite">
        {won
          ? `Done! Sweeps ended at ${state.sweepMs} ms`
          : fb
            ? fb.correct
              ? `✓ ${LABEL[fb.pattern]} · +${fb.points}`
              : `${fb.given == null ? '⏱ Time ran out' : '✗ Not quite'} · it was ${LABEL[fb.pattern].toLowerCase()}`
            : phase === 'answer'
              ? 'Which way did the two sweeps go?'
              : phase === 'play' || phase === 'ready'
                ? 'Listen…'
                : 'Each sweep rises or falls in pitch. Pick the pattern you heard.'}
      </p>
      <div className="ps-answers">
        {PATTERNS.map((p, i) => {
          const cls = fb ? (p === fb.pattern ? ' is-right' : p === fb.given ? ' is-wrong' : ' is-dim') : '';
          const [a, b] = dirs(p);
          return (
            <button
              key={p}
              type="button"
              className={`ps-answer${cls}`}
              disabled={phase !== 'answer'}
              aria-label={`${LABEL[p]} (key ${i + 1})`}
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
              <span className="ps-key">{i + 1}</span>
              <span className="ps-arrows">
                <Arrow dir={a} />
                <Arrow dir={b} />
              </span>
            </button>
          );
        })}
      </div>
      <div className="ps-strip" aria-hidden>
        {Array.from({ length: state.settings.trials }, (_, i) => (
          <span key={i} className={state.records[i] ? (state.records[i].correct ? 'is-right' : 'is-wrong') : undefined} style={{ '--i': i } as CSSProperties} />
        ))}
      </div>
    </div>
  );
}
