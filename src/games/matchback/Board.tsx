import type { CSSProperties } from 'react';
import { FaceView } from './cards';
import { BACK, type MatchBackState, type MatchBackSummary } from './engine';

export type Phase = 'intro' | 'gap' | 'stim';

export interface Flash {
  kind: 'correct' | 'wrong';
  key: number;
}

interface Props {
  state: MatchBackState;
  phase: Phase;
  /** Index of the card on screen (or just gone, during a gap). */
  shown: number;
  started: boolean;
  won: boolean;
  flash: Flash | null;
  timeLeft: number;
  secondsLeft: number;
  multiplier: number;
  summary: MatchBackSummary | null;
  onAnswer: (match: boolean) => void;
}

const STRIP_MAX = 40;

export function Board({ state, phase, shown, started, won, flash, timeLeft, secondsLeft, multiplier, summary, onAnswer }: Props) {
  const n = state.answers.length;
  const playing = started && !won;
  const strip = state.answers.slice(-STRIP_MAX);
  const low = playing && secondsLeft <= 10;
  // Face-down cards already dealt, newest last: the pile shows how many have gone by (up to two).
  const behind = started && !won ? Math.min(BACK, phase === 'gap' ? shown + 1 : shown) : 0;
  let stage;
  if (won && summary) {
    stage = (
      <span className="mb-done">
        <strong>Time!</strong>
        <span className="muted small">
          {summary.correct} right · {summary.accuracy}% · matches {summary.hits}/{summary.matches} · best streak {summary.bestStreak}
        </span>
      </span>
    );
  } else if (!started) {
    stage = <span className="mb-ready">READY</span>;
  } else if (phase === 'gap') {
    stage = null;
  } else {
    stage = (
      <span className="mb-card-wrap">
        <span className="mb-card" key={shown}>
          <FaceView id={state.cards[shown]} className="mb-face" />
        </span>
        {phase === 'intro' && <span className="mb-caption">Remember this one ({shown + 1} of {BACK})</span>}
      </span>
    );
  }
  return (
    <div className={`mb-board${won ? ' is-won' : ''}${low ? ' is-low' : ''}`}>
      <div className="mb-top">
        <span className={`mb-chip${multiplier > 1 ? ' is-hot' : ''}`} key={multiplier}>
          ×{multiplier}
        </span>
        <span className="mb-chip mb-clock" aria-label={`${secondsLeft} seconds left`}>
          {secondsLeft}s
        </span>
      </div>
      <div className="mb-timebar" aria-hidden>
        <span style={{ '--p': timeLeft } as CSSProperties} />
      </div>
      <p className="mb-legend">
        Same as the card <strong>two before</strong> it?
      </p>
      <div className="mb-stage">
        <div className="mb-pile" aria-hidden>
          {Array.from({ length: behind }, (_, i) => (
            <span key={shown - behind + i} className="mb-back" style={{ '--i': i } as CSSProperties} />
          ))}
        </div>
        {/* Feedback is a short tint behind the card, so the next card is never shaken or marked by it. */}
        {flash && !won && <span className={`mb-flash flash-${flash.kind}`} key={flash.key} aria-hidden />}
        <div className="mb-inner">{stage}</div>
      </div>
      <div className="mb-answers" role="group" aria-label="Answer">
        {[false, true].map((match) => (
          <button
            key={String(match)}
            type="button"
            className={`mb-answer ${match ? 'is-yes' : 'is-no'}`}
            disabled={!playing}
            aria-label={match ? 'Yes, same as two back (right arrow)' : 'No, different (left arrow)'}
            onPointerDown={(e) => {
              if (e.button !== 0) return;
              e.preventDefault();
              onAnswer(match);
            }}
            onKeyDown={(e) => {
              if (e.repeat) return;
              if (e.key === 'Enter' || e.key === ' ') {
                e.preventDefault();
                onAnswer(match);
              }
            }}
          >
            <span aria-hidden>{match ? '→' : '←'}</span> {match ? 'Yes' : 'No'}
          </button>
        ))}
      </div>
      <div className="mb-strip" aria-hidden>
        {strip.map((a, i) => (
          <span key={n - strip.length + i} className={a.correct ? 'is-correct' : 'is-wrong'} style={{ '--i': i } as CSSProperties} />
        ))}
      </div>
      <p className="mb-hint muted small">← No · → Yes. Compare with the card two before, not the one just before.</p>
    </div>
  );
}
