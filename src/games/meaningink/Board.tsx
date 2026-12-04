import type { CSSProperties } from 'react';
import { colorLabel, currentTrial, type MeaningInkState, type MeaningInkSummary } from './engine';

export type Phase = 'gap' | 'stim';

/** Feedback for the last answer, with a key so the same kind can flash twice in a row. */
export interface Flash {
  kind: 'correct' | 'wrong';
  key: number;
}

interface Props {
  state: MeaningInkState;
  phase: Phase;
  started: boolean;
  won: boolean;
  flash: Flash | null;
  /** 1 → 0 */
  timeLeft: number;
  secondsLeft: number;
  /** Multiplier the next right answer earns. */
  multiplier: number;
  summary: MeaningInkSummary | null;
  onAnswer: (yes: boolean) => void;
}

/** Results shown in the strip: only the latest ones, so it never grows past two rows. */
const STRIP_MAX = 40;

export function Board({ state, phase, started, won, flash, timeLeft, secondsLeft, multiplier, summary, onAnswer }: Props) {
  const n = state.answers.length;
  const playing = started && !won;
  const strip = state.answers.slice(-STRIP_MAX);
  const low = playing && secondsLeft <= 10;
  const trial = currentTrial(state);
  let stage;
  if (won && summary) {
    stage = (
      <span className="mi-done">
        <strong>Time!</strong>
        <span className="muted small">
          {summary.correct} right · {summary.accuracy}% · best streak {summary.bestStreak}
          {summary.conflictCostMs != null && <> · conflict cost {summary.conflictCostMs} ms</>}
        </span>
      </span>
    );
  } else if (!started) {
    stage = <span className="mi-ready">READY</span>;
  } else if (phase === 'stim') {
    stage = (
      <span
        className="mi-pair"
        key={n}
        role="img"
        aria-label={`Meaning: ${colorLabel(trial.left)}. Ink: the word ${colorLabel(trial.word)} in ${colorLabel(trial.ink)}.`}
      >
        <span className="mi-card">
          <span className="mi-label">meaning</span>
          <span className="mi-word mi-plain">
            {colorLabel(trial.left).toUpperCase()}
          </span>
        </span>
        <span className="mi-card">
          <span className="mi-label">ink</span>
          <span className="mi-word" data-mi-ink={trial.ink}>
            {colorLabel(trial.word).toUpperCase()}
          </span>
        </span>
      </span>
    );
  } else {
    stage = null;
  }
  return (
    <div className={`mi-board${won ? ' is-won' : ''}${low ? ' is-low' : ''}`}>
      <div className="mi-top">
        <span className={`mi-chip${multiplier > 1 ? ' is-hot' : ''}`} key={multiplier}>
          ×{multiplier}
        </span>
        <span className="mi-chip mi-clock" aria-label={`${secondsLeft} seconds left`}>
          {secondsLeft}s
        </span>
      </div>
      <div className="mi-timebar" aria-hidden>
        <span style={{ '--p': timeLeft } as CSSProperties} />
      </div>
      <p className="mi-legend">
        Does the <strong>left word’s meaning</strong> match the <strong>right word’s ink</strong>?
      </p>
      <div className="mi-stage">
        <div className={`mi-inner${flash && !won ? ` flash-${flash.kind}` : ''}`} key={flash?.key ?? 0}>
          {stage}
        </div>
      </div>
      <div className="mi-answers" role="group" aria-label="Answer">
        {[false, true].map((yes) => (
          <button
            key={String(yes)}
            type="button"
            className={`mi-answer ${yes ? 'is-yes' : 'is-no'}`}
            disabled={!playing}
            aria-label={yes ? 'Yes, they match (right arrow)' : 'No, they differ (left arrow)'}
            onPointerDown={(e) => {
              // Pointer-down: a reaction-time game can't wait for click. Only the main button answers.
              if (e.button !== 0) return;
              e.preventDefault();
              onAnswer(yes);
            }}
            onKeyDown={(e) => {
              if (e.repeat) return;
              if (e.key === 'Enter' || e.key === ' ') {
                e.preventDefault();
                onAnswer(yes);
              }
            }}
          >
            <span aria-hidden>{yes ? '→' : '←'}</span> {yes ? 'Yes' : 'No'}
          </button>
        ))}
      </div>
      <div className="mi-strip" aria-hidden>
        {strip.map((a, i) => (
          <span key={n - strip.length + i} className={a.correct ? 'is-correct' : 'is-wrong'} style={{ '--i': i } as CSSProperties} />
        ))}
      </div>
      <p className="mi-hint muted small">← No · → Yes. Read the left word; look at the right word’s color, not what it says.</p>
    </div>
  );
}
