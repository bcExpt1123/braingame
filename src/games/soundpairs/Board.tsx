import type { CSSProperties } from 'react';
import { pairsFound, parFlips, type SoundPairsState } from './engine';
import { gridOf, type GridId } from './settings';
import { soundLabel } from './sounds';

interface Props {
  state: SoundPairsState;
  grid: GridId;
  started: boolean;
  won: boolean;
  /** Card currently sounding, for the pulse. */
  playing: { card: number; key: number } | null;
  missKey: number;
  soundOk: boolean;
  onFlip: (i: number) => void;
  onTest: () => void;
}

/** Pair colors for matched cards. */
const HUES = [170, 10, 45, 265, 210, 330, 95, 25, 190, 290, 135, 350, 60, 230, 0];

function Speaker() {
  return (
    <svg viewBox="0 0 40 40" className="sp-speaker" aria-hidden>
      <path d="M8 16 H14 L22 9 V31 L14 24 H8 Z" />
      <path className="sp-w1" d="M26 15 Q30 20 26 25" />
      <path className="sp-w2" d="M29 11 Q36 20 29 29" />
    </svg>
  );
}

export function Board({ state, grid, started, won, playing, missKey, soundOk, onFlip, onTest }: Props) {
  const g = gridOf(grid);
  const par = parFlips(state.sounds.length);
  return (
    <div className={`sp-board${won ? ' is-won' : ''}`}>
      <div className="qm-top">
        <span className="qm-chip">Pairs {pairsFound(state)}/{state.sounds.length}</span>
        <span className="qm-chip">Flips {state.flips} · par {par}</span>
      </div>
      {!started && (
        <div className="sp-sound">
          <span aria-hidden>🔊</span>
          <span>
            <strong>Turn your sound on.</strong> Every card hides a sound, not a picture.
          </span>
          <button type="button" className="btn small" onClick={onTest}>
            Test sound
          </button>
          {!soundOk && <span className="sp-warn">Sound isn't available in this browser.</span>}
        </div>
      )}
      <div className="sp-grid" style={{ '--cols': g.cols } as CSSProperties}>
        {state.cards.map((pair, i) => {
          const up = state.up.includes(i);
          const done = state.matched[i];
          const missed = up && state.up.length === 2 && state.cards[state.up[0]] !== state.cards[state.up[1]];
          const cls = done ? ' is-matched' : up ? ` is-up${missed ? ' is-miss' : ''}` : '';
          return (
            <button
              key={i}
              type="button"
              className={`sp-card${cls}${playing?.card === i ? ' is-playing' : ''}`}
              data-miss={missed ? missKey : undefined}
              style={{ '--i': i, '--h': HUES[pair % HUES.length] } as CSSProperties}
              disabled={!started || won || done}
              aria-label={done ? `Card ${i + 1}: matched, ${soundLabel(state.sounds[pair])}` : up ? `Card ${i + 1}: face up, tap to hear again` : `Card ${i + 1}`}
              onClick={() => onFlip(i)}
            >
              {done ? <span className="sp-label">{soundLabel(state.sounds[pair])}</span> : up ? <Speaker key={playing?.card === i ? playing.key : 0} /> : <span className="sp-back" />}
            </button>
          );
        })}
      </div>
      <p className="sp-status muted small" aria-live="polite">
        {won
          ? `All ${state.sounds.length} pairs in ${state.flips} flips (par ${par}).`
          : started
            ? 'Tap two cards to hear them. Matching sounds stay up. Tap a face-up card to hear it again.'
            : 'Find the pairs of matching sounds.'}
      </p>
    </div>
  );
}
