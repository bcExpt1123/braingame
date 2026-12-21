import type { CSSProperties } from 'react';
import { trialIndex, type LevelChange, type ListenBackState } from './engine';
import type { SpeechStatus } from './speech';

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
  state: ListenBackState;
  /** False before Start. */
  started: boolean;
  won: boolean;
  phase: 'intro' | 'trial';
  intro: Intro;
  /** True while the current card is being spoken. */
  speaking: boolean;
  /** Key of the card being spoken, so the speaker's pulse restarts on every card. */
  trialKey: string;
  voice: SpeechStatus;
  /** True once Match was pressed on the current trial. */
  pressed: boolean;
  flash: Flash | null;
  onMatch: () => void;
}

const FLASH_TEXT: Record<Flash['kind'], string> = { hit: 'Match!', false_alarm: 'Not a match', miss: 'Missed a match' };
const CHANGE_TEXT: Record<LevelChange, string> = { up: '↑ Level up', down: '↓ Level down', same: 'Same level' };

/** A speaker drawn from plain shapes, with three sound waves that pulse while a card is spoken. */
function Speaker({ speaking, trialKey }: { speaking: boolean; trialKey: string }) {
  return (
    <svg className={`lb-speaker${speaking ? ' is-speaking' : ''}`} viewBox="0 0 120 100" aria-hidden key={speaking ? trialKey : 'quiet'}>
      <rect className="lb-cone" x="10" y="36" width="20" height="28" rx="4" />
      <polygon className="lb-cone" points="28,36 54,16 54,84 28,64" />
      {[0, 1, 2].map((i) => (
        <path
          key={i}
          className="lb-wave"
          style={{ '--i': i } as CSSProperties}
          d={`M ${66 + i * 14} ${34 - i * 10} Q ${80 + i * 18} 50 ${66 + i * 14} ${66 + i * 10}`}
        />
      ))}
    </svg>
  );
}

export function Board({ state, started, won, phase, intro, speaking, trialKey, voice, pressed, flash, onMatch }: Props) {
  const done = trialIndex(state);
  const total = state.trials.length;
  const showIntro = started && !won && phase === 'intro';
  const noVoice = voice === 'none';
  const waiting = started && !won && voice === 'checking';

  return (
    <div className={`lb-board${won ? ' is-won' : ''}`}>
      <div className="lb-top">
        <span className="qm-chip">{state.n}-back</span>
        <div className="lb-progress" aria-hidden>
          <span style={{ '--p': won ? 1 : phase === 'intro' ? 0 : done / total } as CSSProperties} />
        </div>
        <span className="lb-count muted small">
          {won ? 'Done' : `Block ${Math.min(state.blocks.length + 1, state.totalBlocks)}/${state.totalBlocks}`}
        </span>
      </div>
      <p className="lb-hint muted small">
        Press <strong>Match</strong> when the card you hear is the same as{' '}
        <strong>{state.n === 1 ? 'the one before' : `the one ${state.n} steps back`}</strong>.
      </p>
      <div
        className={`lb-stage${flash && !won && !showIntro ? ` flash-${flash.kind}` : ''}`}
        // A new key replays the stage flash even when two results in a row are the same kind.
        key={flash?.key ?? 0}
      >
        {noVoice ? (
          <div className="lb-novoice" role="alert">
            <strong>No voice available</strong>
            <span className="small">
              This browser has no speech voice, so the cards can't be spoken. Try another browser, or add a text-to-speech voice in your
              system settings, then reload the page.
            </span>
          </div>
        ) : won ? (
          <div className="lb-win">
            <Speaker speaking={false} trialKey="won" />
            <span className="lb-done">Done!</span>
          </div>
        ) : waiting ? (
          <span className="lb-ready small muted">Getting the voice ready…</span>
        ) : showIntro ? (
          <div className="lb-intro" key={`intro-${intro.block}`} aria-live="polite">
            <span className="lb-intro-block muted small">Block {intro.block} of {state.totalBlocks}</span>
            <span className="lb-intro-n">{intro.n}-back</span>
            {intro.change && (
              <span className={`lb-intro-change is-${intro.change}`}>
                {CHANGE_TEXT[intro.change]}
                {intro.errors != null && ` · ${intro.errors} error${intro.errors === 1 ? '' : 's'}`}
              </span>
            )}
            <span className="muted small">Listen…</span>
          </div>
        ) : !started ? (
          <div className="lb-win">
            <Speaker speaking={false} trialKey="idle" />
            <span className="lb-ready">Sound on</span>
          </div>
        ) : (
          <Speaker speaking={speaking} trialKey={trialKey} />
        )}
        {flash && !won && !showIntro && !noVoice && <span className={`lb-feedback is-${flash.kind}`}>{FLASH_TEXT[flash.kind]}</span>}
      </div>
      <button
        type="button"
        className={`lb-match${pressed ? ' is-pressed' : ''}`}
        disabled={!started || won || noVoice}
        aria-label="Match (Space, M or J)"
        onPointerDown={(e) => {
          if (e.button !== 0) return;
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
        <span className="lb-match-label">Match</span>
        <kbd aria-hidden>Space · M · J</kbd>
      </button>
    </div>
  );
}
