import type { CSSProperties, ReactNode, PointerEvent as ReactPointerEvent } from 'react';
import { isDone, summarize, type ReactionState, type TrialResult } from './engine';
import { CHOICE_KEYS } from './settings';

/** Result of the last trial (or a false start), with a key so the same kind can flash twice in a row. */
export interface Flash {
  kind: TrialResult | 'early';
  rtMs: number | null;
  key: number;
}

interface Props {
  state: ReactionState;
  /** False before Start. */
  started: boolean;
  paused: boolean;
  won: boolean;
  /** The light that is on, or null. */
  lit: number | null;
  /** In the dark wait before the light. */
  waiting: boolean;
  flash: Flash | null;
  onPress: (light: number, e: { timeStamp: number }) => void;
}

const FLASH_TEXT: Record<Exclude<Flash['kind'], 'hit'>, string> = {
  wrong: 'Wrong light',
  miss: 'Too slow',
  early: 'Too early!',
};

/** Reaction times above this are drawn as full bars. */
const CHART_MAX_MS = 1000;

function RtChart({ state, won }: { state: ReactionState; won: boolean }) {
  const n = state.trials.length;
  const s = summarize(state);
  const w = 100 / n;
  const label = s.hits ? `Reaction time per trial; median ${s.medianRtMs} ms, best ${s.bestRtMs} ms` : 'Reaction time per trial';
  return (
    <figure className="rl-chart" aria-label={label}>
      <svg viewBox="0 0 100 40" preserveAspectRatio="none" role="img" aria-label={label}>
        {state.responses.map((r, i) => {
          const h = r.rtMs == null ? 40 : (Math.min(r.rtMs, CHART_MAX_MS) / CHART_MAX_MS) * 40;
          return (
            <rect
              key={i}
              className={`is-${r.result}`}
              x={i * w + w * 0.15}
              y={40 - h}
              width={w * 0.7}
              height={h}
              style={{ '--i': i } as CSSProperties}
            >
              <title>{`#${i + 1}: ${r.result === 'miss' ? 'missed' : `${r.rtMs} ms${r.result === 'wrong' ? ' (wrong light)' : ''}`}`}</title>
            </rect>
          );
        })}
        {s.hits > 1 && <line className="rl-median" x1="0" x2="100" y1={40 - (Math.min(s.medianRtMs, CHART_MAX_MS) / CHART_MAX_MS) * 40} y2={40 - (Math.min(s.medianRtMs, CHART_MAX_MS) / CHART_MAX_MS) * 40} />}
      </svg>
      <figcaption className="muted small">
        {s.hits ? (
          <>
            median <strong>{s.medianRtMs} ms</strong> · best {s.bestRtMs} ms · spread ±{s.spreadMs} ms
          </>
        ) : won ? (
          'No right presses'
        ) : (
          'Your reaction times show up here'
        )}
      </figcaption>
    </figure>
  );
}

export function Board({ state, started, paused, won, lit, waiting, flash, onPress }: Props) {
  const done = isDone(state);
  const active = started && !paused && !done;
  const s = won ? summarize(state) : null;
  const keys = state.lights === 1 ? ['Space'] : CHOICE_KEYS[state.lights as 2 | 3 | 4];
  const down = (light: number) => (e: ReactPointerEvent) => {
    // Pointer-down: a reaction-time game can't wait for click.
    e.preventDefault();
    if (active) onPress(light, e);
  };

  let message: ReactNode = null;
  if (won) {
    // The done message takes the place of the lights.
  } else if (!started) {
    message = <span className="rl-msg muted">Press Start</span>;
  } else if (paused) {
    message = <span className="rl-msg muted">Paused: this trial starts over</span>;
  } else if (flash) {
    message = (
      <span key={flash.key} className={`rl-msg rl-feedback is-${flash.kind}`}>
        {flash.kind === 'hit' ? `${flash.rtMs} ms` : FLASH_TEXT[flash.kind]}
      </span>
    );
  } else if (waiting) {
    message = <span className="rl-msg muted">{state.lights === 1 ? 'Wait for the light…' : 'Wait for a light…'}</span>;
  }

  return (
    <div className={`rl-board${won ? ' is-won' : ''}`}>
      <div className="rl-progress" aria-hidden>
        <span style={{ '--p': state.responses.length / state.trials.length } as CSSProperties} />
      </div>
      <div
        className={`rl-stage${lit != null ? ' is-on' : ''}${flash?.kind === 'early' && !won ? ' is-early' : ''}`}
        style={{ '--n': state.lights } as CSSProperties}
        // One light: anywhere on the stage counts.
        onPointerDown={state.lights === 1 ? down(0) : undefined}
      >
        {won && s ? (
          <span className="rl-done">
            <strong>Done!</strong>
            <span className="muted small">{s.hits ? `median ${s.medianRtMs} ms · ${s.accuracy}% right` : `${s.accuracy}% right`}</span>
          </span>
        ) : (
          <div className="rl-lights">
            {Array.from({ length: state.lights }, (_, i) => (
              <button
                key={i}
                type="button"
                className={`rl-light${lit === i ? ' is-lit' : ''}`}
                disabled={!active}
                aria-label={`Light ${i + 1} (${keys[i]})`}
                onPointerDown={state.lights === 1 ? undefined : down(i)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') {
                    e.preventDefault();
                    if (active) onPress(i, e);
                  }
                }}
              >
                <span className="rl-bulb" aria-hidden />
                <kbd className="rl-key">{keys[i]}</kbd>
              </button>
            ))}
          </div>
        )}
        <div className="rl-status" aria-live="polite">
          {message}
        </div>
      </div>
      <RtChart state={state} won={won} />
      <p className="rl-hint muted small">
        {state.lights === 1
          ? 'Press Space or J (or tap) the moment the light comes on. Not before!'
          : `Press ${keys.join(' / ')} (or 1–${state.lights}, or tap the light) for the light that comes on.`}
      </p>
    </div>
  );
}
