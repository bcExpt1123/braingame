import { memo, type CSSProperties } from 'react';
import { currentLevel, depthOf, dropText, LANES, summarize, type FallingState } from './engine';

export type KeyId = '0' | '1' | '2' | '3' | '4' | '5' | '6' | '7' | '8' | '9' | 'back' | 'enter';

/** A cleared drop popping, or a landed one splashing, drawn for a moment where it was. */
export interface Burst {
  kind: 'cleared' | 'landed';
  lane: number;
  depth: number;
  text: string;
  key: number;
}

interface Props {
  state: FallingState;
  /** Game time to draw the drops at, ms. */
  clock: number;
  entry: string;
  bursts: Burst[];
  /** Changes on each wrong answer, to replay the shake. */
  wrongKey: number;
  /** False before Start (and after Stop). */
  started: boolean;
  won: boolean;
  onKey: (key: KeyId) => void;
}

/** Keypad layout, row by row (phone style). */
const KEYS: KeyId[][] = [
  ['7', '8', '9'],
  ['4', '5', '6'],
  ['1', '2', '3'],
  ['back', '0', 'enter'],
];

const Key = memo(function Key({ id, index, onKey }: { id: KeyId; index: number; onKey: (k: KeyId) => void }) {
  const label = id === 'back' ? '⌫' : id === 'enter' ? '↵' : id;
  const name = id === 'back' ? 'Delete' : id === 'enter' ? 'Submit' : id;
  return (
    <button
      type="button"
      className={`fs-key${id === 'enter' ? ' fs-key-enter' : id === 'back' ? ' fs-key-back' : ''}`}
      style={{ '--i': index } as CSSProperties}
      aria-label={name}
      onPointerDown={(e) => {
        // Pointer-down feels faster than click, and keeps focus (and the phone keyboard) away. Main button only.
        if (e.button !== 0) return;
        e.preventDefault();
        onKey(id);
      }}
      onKeyDown={(e) => {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          // Keeps the window's Enter handler from answering as well.
          e.stopPropagation();
          if (!e.repeat) onKey(id);
        }
      }}
    >
      {label}
    </button>
  );
});

const pos = (lane: number, depth: number) => ({ '--lane': lane, '--lanes': LANES, '--y': depth }) as CSSProperties;

export function Board({ state, clock, entry, bursts, wrongKey, started, won, onKey }: Props) {
  const level = currentLevel(state);
  // The drop that lands first is the one to answer first.
  const urgent = state.drops.reduce<number | null>((best, d) => {
    if (best == null) return d.id;
    const b = state.drops.find((x) => x.id === best)!;
    return d.spawnAt + d.fallMs < b.spawnAt + b.fallMs ? d.id : best;
  }, null);
  const s = won ? summarize(state) : null;
  return (
    <div className={`fs-board${won ? ' is-won' : ''}`}>
      <div className="qm-top">
        <span className="qm-chip">Level {level}</span>
        <span className="qm-chip">{state.cleared.length} cleared</span>
        <span className="fs-lives" aria-label={`${state.livesLeft} of ${state.lives} lives left`}>
          {Array.from({ length: state.lives }, (_, i) => (
            <span key={i} className={i < state.livesLeft ? 'is-on' : 'is-off'} aria-hidden>
              ♥
            </span>
          ))}
        </span>
      </div>
      <div className="fs-field" role="img" aria-label={started ? `${state.drops.length} problems falling` : 'Falling problems appear here'}>
        {!started && <span className="fs-ready">READY</span>}
        {started &&
          state.drops.map((d) => (
            <span
              key={d.id}
              className={`fs-drop${d.id === urgent ? ' is-urgent' : ''}`}
              style={pos(d.lane, depthOf(d, clock))}
            >
              {dropText(d.problem)}
            </span>
          ))}
        {bursts.map((b) => (
          <span key={b.key} className={`fs-drop fs-burst is-${b.kind}`} style={pos(b.lane, b.depth)} aria-hidden>
            {b.text}
          </span>
        ))}
        {won && s && (
          <span className="fs-done">
            <strong>Done!</strong>
            <span className="muted small">
              {s.cleared} cleared · level {s.maxLevel}
            </span>
          </span>
        )}
        <span className="fs-ground" aria-hidden />
      </div>
      <div className="fs-entry" key={wrongKey} aria-live="polite">
        <span className={`fs-slot${entry ? '' : ' is-empty'}${wrongKey ? ' is-wrong' : ''}`}>{entry || '?'}</span>
      </div>
      <div className="fs-keypad" role="group" aria-label="Keypad">
        {KEYS.flatMap((row, r) => row.map((id, c) => <Key key={id} id={id} index={r + c} onKey={onKey} />))}
      </div>
    </div>
  );
}
