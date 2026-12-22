import type { CSSProperties } from 'react';
import type { ToneHuntState, Trial, TrialResult } from './engine';

export type Phase = 'idle' | 'hold' | 'trial' | 'feedback' | 'done';

interface Props {
  state: ToneHuntState;
  phase: Phase;
  /** Trial on screen: the current one, or the one just finished during feedback. */
  trial: Trial;
  /** 'target' while the target tone plays, a slot index during the sequence, or null. */
  cursor: 'target' | number | null;
  taps: boolean[];
  /** Feedback flash for the last tap. */
  flash: { kind: 'hit' | 'false'; key: number } | null;
  result: TrialResult | null;
  soundOk: boolean;
  onTap: () => void;
  onTest: () => void;
}

export function Board({ state, phase, trial, cursor, taps, flash, result, soundOk, onTap, onTest }: Props) {
  const won = phase === 'done';
  const n = state.results.length;
  const index = phase === 'trial' || phase === 'hold' || phase === 'idle' ? n : n - 1;
  const showResult = (phase === 'feedback' || won) && result;
  return (
    <div className={`th-board${won ? ' is-won' : ''}`}>
      <div className="qm-top">
        <span className="qm-chip">Trial {Math.min(index + 1, state.settings.trials)}/{state.settings.trials}</span>
        <span className="qm-chip">Gap {Math.round((phase === 'trial' ? trial.gap : state.gap) * 100)}¢</span>
      </div>
      {phase === 'idle' && (
        <div className="th-sound">
          <span className="th-sound-icon" aria-hidden>
            🔊
          </span>
          <span>
            <strong>Turn your sound on.</strong> This game is all listening.
          </span>
          <button type="button" className="btn small" onClick={onTest}>
            Test sound
          </button>
          {!soundOk && <span className="th-warn">Sound isn't available in this browser.</span>}
        </div>
      )}
      <div className={`th-target${cursor === 'target' ? ' is-playing' : ''}`} aria-hidden>
        <span>♪</span>
        <small>{cursor === 'target' ? 'Target' : 'target'}</small>
      </div>
      <div className="th-slots" aria-hidden>
        {trial.tones.map((_, i) => {
          let cls = '';
          if (showResult) {
            if (trial.isTarget[i]) cls = result.taps[i] ? ' is-hit' : ' is-miss';
            else if (result.taps[i]) cls = ' is-false';
          } else if (phase === 'trial') {
            if (cursor === i) cls = ' is-now';
            else if (typeof cursor === 'number' && i < cursor) cls = ' is-past';
            if (taps[i]) cls += ' is-tapped';
          }
          return <span key={i} className={`th-slot${cls}`} style={{ '--i': i } as CSSProperties} />;
        })}
      </div>
      <button
        type="button"
        className={`th-tap${flash ? ` flash-${flash.kind}` : ''}`}
        key={flash?.key ?? 0}
        disabled={phase !== 'trial'}
        aria-label="Tap when the target plays (Space or J)"
        onPointerDown={(e) => {
          e.preventDefault();
          onTap();
        }}
        onKeyDown={(e) => {
          if (e.key === 'Enter') {
            e.preventDefault();
            onTap();
          }
        }}
      >
        {won ? 'Done!' : phase === 'trial' ? (cursor === 'target' ? 'Listen…' : 'Tap on the target') : phase === 'feedback' ? '' : 'Tap'}
      </button>
      <p className="th-status" aria-live="polite">
        {showResult
          ? `${result.hits} of ${result.targets} targets${result.falseTaps ? ` · ${result.falseTaps} false tap${result.falseTaps > 1 ? 's' : ''}` : ''}${won ? '' : result.misses + result.falseTaps === 0 ? ' · closer next time' : ''}`
          : phase === 'trial'
            ? cursor === 'target'
              ? 'Remember this tone.'
              : 'Tap (Space or J) every time the target tone plays.'
            : '\u00a0'}
      </p>
      <div className="th-strip" aria-hidden>
        {Array.from({ length: state.settings.trials }, (_, i) => {
          const r = state.results[i];
          return <span key={i} className={r ? (r.misses + r.falseTaps === 0 ? 'is-right' : 'is-wrong') : undefined} style={{ '--i': i } as CSSProperties} />;
        })}
      </div>
    </div>
  );
}
