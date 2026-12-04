import type { CSSProperties } from 'react';
import { radiusFor, type Ball, type BallTrackSummary, type RoundResult } from './engine';
import { ROUNDS } from './settings';

export type Phase = 'show' | 'move' | 'pick' | 'reveal';

interface Props {
  balls: Ball[];
  targetIds: number[];
  targets: number;
  phase: Phase;
  /** 1 → 0 through the show and move phases. */
  phaseLeft: number;
  picks: number[];
  /** The round just scored, during the reveal. */
  last: RoundResult | null;
  round: number;
  started: boolean;
  paused: boolean;
  won: boolean;
  summary: BallTrackSummary | null;
  onPick: (id: number) => void;
}

function prompt({ phase, targets, picks, last }: Pick<Props, 'phase' | 'targets' | 'picks' | 'last'>): string {
  switch (phase) {
    case 'show':
      return `Watch the ${targets} lit balls`;
    case 'move':
      return 'Keep your eyes on them…';
    case 'pick':
      return `Tap the ${targets} balls that lit up (${picks.length}/${targets})`;
    case 'reveal':
      return last ? (last.perfect ? `All ${last.targets} found!` : `${last.found} of ${last.targets} found`) : '';
  }
}

export function Board({ balls, targetIds, targets, phase, phaseLeft, picks, last, round, started, paused, won, summary, onPick }: Props) {
  const size = radiusFor(balls.length) * 2 * 100;
  const playing = started && !won;
  return (
    <div className={`bt-board${won ? ' is-won' : ''}`}>
      <div className="bt-top">
        <span className="bt-chip">
          Round {Math.max(1, round)}/{ROUNDS}
        </span>
        <span className="bt-prompt" aria-live="polite">
          {won && summary ? `Done! ${summary.found} of ${summary.totalTargets} found` : playing ? prompt({ phase, targets, picks, last }) : 'Press Start'}
        </span>
      </div>
      <div className="bt-bar" aria-hidden>
        <span style={{ '--p': playing && (phase === 'show' || phase === 'move') ? phaseLeft : 0 } as CSSProperties} />
      </div>
      <div className={`bt-arena phase-${playing ? phase : 'idle'}`} style={{ '--ball': `${size}%` } as CSSProperties}>
        {balls.map((b, id) => {
          const target = targetIds.includes(id);
          const picked = picks.includes(id);
          const cls = ['bt-ball'];
          /** Said to screen readers along with the ball number: the same things the colors show. */
          let state = '';
          if (playing && phase === 'show' && target) {
            cls.push('is-target');
            state = ', target';
          }
          if (playing && phase === 'pick' && picked) {
            cls.push('is-picked');
            state = ', picked';
          }
          if ((phase === 'reveal' || won) && last) {
            if (target) {
              cls.push(picked ? 'is-found' : 'is-missed');
              state = picked ? ', target found' : ', target missed';
            } else if (picked) {
              cls.push('is-wrong');
              state = ', wrong pick';
            }
          }
          return (
            <button
              key={id}
              type="button"
              className={cls.join(' ')}
              style={{ left: `${b.x * 100}%`, top: `${b.y * 100}%`, '--i': id } as CSSProperties}
              disabled={!playing || phase !== 'pick' || paused}
              aria-label={`Ball ${id + 1}${state}`}
              aria-pressed={phase === 'pick' ? picked : undefined}
              onClick={() => onPick(id)}
            />
          );
        })}
        {won && summary && (
          <span className="bt-done">
            <strong>Done!</strong>
            <span className="muted small">
              {summary.perfect} perfect of {summary.rounds} · {summary.accuracy}% found · up to {summary.maxTargets} targets
            </span>
          </span>
        )}
      </div>
      <p className="bt-hint muted small">
        {phase === 'pick' && playing ? 'Tap a picked ball again to take it back. ' : ''}Pause freezes the balls where they are.
      </p>
    </div>
  );
}
