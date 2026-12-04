import type { CSSProperties, KeyboardEvent, PointerEvent } from 'react';
import { fedCount, fishLength, POND_ASPECT, speedFactor, summarize, type Fish, type FishFeedState, type RoundRecord } from './engine';

export type Phase = 'intro' | 'feed' | 'cleared' | 'done';

/** Food crumbs (or a ✗ for a double feed) where a fish was tapped; fades by itself. */
export interface Puff {
  /** Pond widths, like fish positions. */
  x: number;
  y: number;
  kind: 'ok' | 'bad';
  key: number;
}

interface Props {
  fish: Fish[];
  phase: Phase;
  puffs: Puff[];
  state: FishFeedState;
  /** The round just cleared, while its result is up. */
  last: RoundRecord | null;
  round: number;
  started: boolean;
  won: boolean;
  onFeed: (id: number, x: number, y: number) => void;
}

function statusText({ phase, state, last, started, won }: Props): string {
  if (won) {
    const s = summarize(state.records);
    return `Done! ${s.cleanRounds} of ${s.rounds} rounds clean · up to ${s.maxFish} fish`;
  }
  if (!started) return 'Press Start';
  if (phase === 'intro') return `${state.fishCount} hungry fish${state.speedUps ? `, swimming faster (×${speedFactor(state.speedUps).toFixed(1)})` : ''}…`;
  if (phase === 'cleared' && last) {
    const head = last.doubleFeeds === 0 ? '★ Clean round!' : `✓ All fed · ${last.doubleFeeds} double ${last.doubleFeeds === 1 ? 'feed' : 'feeds'}`;
    return state.over ? head : `${head} Next: ${state.fishCount} fish${state.speedUps > last.speedUps ? ', faster' : ''}`;
  }
  return `Feed every fish once · ${fedCount(state)}/${state.fishCount} fed`;
}

/** Our own fish: a round body, a forked tail and one eye, facing right (flipped when swimming left). */
function FishShape() {
  return (
    <svg viewBox="0 0 100 50" aria-hidden>
      <path className="ff-tail" d="M32 25 L4 8 Q12 25 4 42 Z" />
      <ellipse className="ff-body" cx="60" cy="25" rx="36" ry="19" />
      <path className="ff-fin" d="M52 9 Q62 0 74 9 Z" />
      <circle className="ff-eye" cx="82" cy="20" r="5" />
      <circle className="ff-pupil" cx="83.5" cy="20" r="2.4" />
    </svg>
  );
}

export function Board(props: Props) {
  const { fish, phase, puffs, state, round, started, won, onFeed } = props;
  const len = fishLength(fish.length);
  const live = started && !won && phase === 'feed';
  const cleared = phase === 'cleared' && props.last != null;

  const handlers = (id: number, f: Fish) => ({
    onPointerDown: (e: PointerEvent) => {
      e.preventDefault();
      onFeed(id, f.x, f.y);
    },
    onKeyDown: (e: KeyboardEvent) => {
      if (e.key === 'Enter' || e.key === ' ') {
        e.preventDefault();
        onFeed(id, f.x, f.y);
      }
    },
  });

  return (
    <div className={`ff-board${won ? ' is-won' : ''}${live ? '' : ' is-locked'}`}>
      <div className="ff-top">
        <span className="qm-chip">
          Round {round}/{state.totalRounds}
        </span>
        <span className="qm-chip">{props.last && cleared ? props.last.fish : state.fishCount} fish</span>
      </div>
      <p className={`ff-status${cleared ? ' is-ok' : ''}`} aria-live="polite">
        {statusText(props)}
      </p>
      <div
        className={`ff-pond phase-${started ? phase : 'idle'}`}
        style={{ '--len': `${len * 100}%`, aspectRatio: `${POND_ASPECT}` } as CSSProperties}
        role="group"
        aria-label="Pond"
      >
        <span className="ff-weed ff-weed-a" aria-hidden />
        <span className="ff-weed ff-weed-b" aria-hidden />
        {fish.map((f, id) => {
          const left = Math.cos(f.angle) < 0;
          // Tilt with the vertical part of the heading, at most ±35°.
          const tilt = Math.max(-35, Math.min(35, (Math.atan2(Math.sin(f.angle), Math.abs(Math.cos(f.angle))) * 180) / Math.PI));
          return (
            <button
              key={id}
              type="button"
              className="ff-fish"
              style={{ left: `${f.x * 100}%`, top: `${f.y * POND_ASPECT * 100}%`, rotate: `${left ? -tilt : tilt}deg`, scale: left ? '-1 1' : '1 1', '--i': id } as CSSProperties}
              aria-label={`Fish ${id + 1}`}
              aria-disabled={!live}
              tabIndex={live ? 0 : -1}
              {...handlers(id, f)}
            >
              <FishShape />
            </button>
          );
        })}
        {puffs.map((p) => (
          <span key={p.key} className={`ff-puff is-${p.kind}`} style={{ left: `${p.x * 100}%`, top: `${p.y * POND_ASPECT * 100}%` }} aria-hidden>
            {p.kind === 'bad' ? '✗' : (
              <>
                <i />
                <i />
                <i />
              </>
            )}
          </span>
        ))}
        {won && (
          <span className="ff-done">
            <strong>Done!</strong>
          </span>
        )}
      </div>
      <p className="ff-hint muted small">Fed fish look just like hungry ones. Pause freezes the pond.</p>
    </div>
  );
}
