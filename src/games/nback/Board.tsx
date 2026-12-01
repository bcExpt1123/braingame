import type { CSSProperties } from 'react';
import { LETTERS, POSITIONS, trialIndex, type LevelChange, type NBackState } from './engine';
import type { StimulusKind } from './settings';

/** Feedback for the last trial, with a key so the same kind can flash twice in a row. */
export interface Flash {
  kind: 'hit' | 'false_alarm' | 'miss';
  key: number;
}

/** What the pause before a block shows. */
export interface Intro {
  block: number;
  n: number;
  /** null for the first block, or when adaptive is off. */
  change: LevelChange | null;
  errors?: number;
}

interface Props {
  state: NBackState;
  stimulus: StimulusKind;
  /** False before Start: nothing is shown yet. */
  started: boolean;
  won: boolean;
  phase: 'intro' | 'trial';
  intro: Intro;
  /** Item on screen right now, or null between items. */
  item: number | null;
  /** True once Match was pressed on the current trial. */
  pressed: boolean;
  flash: Flash | null;
  onMatch: () => void;
}

const FLASH_TEXT: Record<Flash['kind'], string> = { hit: 'Match!', false_alarm: 'Not a match', miss: 'Missed a match' };
const CHANGE_TEXT: Record<LevelChange, string> = { up: '↑ Level up', down: '↓ Level down', same: 'Same level' };

function Grid({ cell, trialKey }: { cell: number | null; trialKey: string }) {
  return (
    <div className="nb-grid" aria-hidden>
      {Array.from({ length: 9 }, (_, i) => (
        <span
          key={i === cell ? `${i}-${trialKey}` : i}
          className={`nb-cell${i === 4 ? ' nb-center' : ''}${i === cell ? ' is-lit' : ''}`}
          style={{ '--d': (i % 3) + Math.floor(i / 3) } as CSSProperties}
        />
      ))}
    </div>
  );
}

export function Board({ state, stimulus, started, won, phase, intro, item, pressed, flash, onMatch }: Props) {
  const done = trialIndex(state);
  const total = state.trials.length;
  const trialKey = `${state.blocks.length}-${done}`;
  const cell = stimulus === 'position' && item != null ? POSITIONS[item] : null;
  const showIntro = started && !won && phase === 'intro';
  const label = item == null ? '' : stimulus === 'letter' ? LETTERS[item] : 'square lit';

  return (
    <div className={`nb-board${won ? ' is-won' : ''}`}>
      <div className="nb-top">
        <span className="qm-chip">{state.n}-back</span>
        <div className="nb-progress" aria-hidden>
          <span style={{ '--p': won ? 1 : phase === 'intro' ? 0 : done / total } as CSSProperties} />
        </div>
        <span className="nb-count muted small">
          {won ? 'Done' : `Block ${Math.min(state.blocks.length + 1, state.totalBlocks)}/${state.totalBlocks}`}
        </span>
      </div>
      <p className="nb-hint muted small">
        Press <strong>Match</strong> when the {stimulus === 'letter' ? 'letter' : 'square'} is the same as{' '}
        <strong>{state.n === 1 ? 'the one before' : `${state.n} steps back`}</strong>.
      </p>
      <div
        className={`nb-stage${flash && !won && !showIntro ? ` flash-${flash.kind}` : ''}`}
        // A new key replays the stage flash even when two results in a row are the same kind.
        key={flash?.key ?? 0}
      >
        {won ? (
          <div className="nb-win">
            {stimulus === 'position' && <Grid cell={null} trialKey="won" />}
            <span className="nb-done">Done!</span>
          </div>
        ) : showIntro ? (
          <div className="nb-intro" key={`intro-${intro.block}`} aria-live="polite">
            <span className="nb-intro-block muted small">Block {intro.block} of {state.totalBlocks}</span>
            <span className="nb-intro-n">{intro.n}-back</span>
            {intro.change && (
              <span className={`nb-intro-change is-${intro.change}`}>
                {CHANGE_TEXT[intro.change]}
                {intro.errors != null && ` · ${intro.errors} error${intro.errors === 1 ? '' : 's'}`}
              </span>
            )}
          </div>
        ) : !started ? (
          <span className="nb-ready">READY</span>
        ) : stimulus === 'position' ? (
          <Grid cell={cell} trialKey={trialKey} />
        ) : (
          item == null ? (
            <span className="nb-fix" aria-hidden />
          ) : (
            <span className="nb-letter" key={trialKey}>
              {LETTERS[item]}
            </span>
          )
        )}
        <span className="nb-sr" aria-live="polite">{label}</span>
        {flash && !won && !showIntro && <span className={`nb-feedback is-${flash.kind}`}>{FLASH_TEXT[flash.kind]}</span>}
      </div>
      <button
        type="button"
        className={`nb-match${pressed ? ' is-pressed' : ''}`}
        disabled={!started || won}
        aria-label="Match (Space, M or J)"
        onPointerDown={(e) => {
          // Pointer-down feels faster than click for a timed game.
          e.preventDefault();
          onMatch();
        }}
        onKeyDown={(e) => {
          if (e.key === 'Enter') {
            e.preventDefault();
            onMatch();
          }
        }}
      >
        <span className="nb-match-label">Match</span>
        <kbd aria-hidden>Space · M · J</kbd>
      </button>
    </div>
  );
}
