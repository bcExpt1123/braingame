import type { CSSProperties } from 'react';
import { CardFace } from './cards';
import { ANSWER_LABELS, currentIndex, optionsFor, trialCount, type AnswerId, type CardBackState, type CardBackSummary } from './engine';

export type Phase = 'intro' | 'introGap' | 'stim' | 'gap';

export interface Flash {
  kind: 'correct' | 'wrong';
  /** The right answer, shown after a wrong one. */
  expected: AnswerId;
  said: AnswerId;
  key: number;
}

interface Props {
  state: CardBackState;
  phase: Phase;
  /** Index of the card on screen (or just gone, during a gap). */
  shown: number;
  started: boolean;
  won: boolean;
  flash: Flash | null;
  summary: CardBackSummary | null;
  onAnswer: (said: AnswerId) => void;
}

const STRIP_MAX = 40;
/** Cards fanned out in the win animation. */
const FAN = 5;

function labelOf(id: AnswerId, four: boolean): string {
  return id === 'none' && four ? 'Neither' : ANSWER_LABELS[id];
}

function keyHint(id: AnswerId, i: number, four: boolean): string {
  if (four) return String(i + 1);
  return id === 'match' ? '→' : '←';
}

function question(state: CardBackState): string {
  const back = state.n === 1 ? 'the card before' : `the card ${state.n} back`;
  if (state.dimension === 'both') return `Compare with ${back}: same suit, same rank, both or neither?`;
  return `Same ${state.dimension} as ${back}?`;
}

export function Board({ state, phase, shown, started, won, flash, summary, onAnswer }: Props) {
  const four = state.dimension === 'both';
  const options = optionsFor(state.dimension);
  const total = trialCount(state);
  const done = state.answers.length;
  const playing = started && !won;
  const strip = state.answers.slice(-STRIP_MAX);
  // Face-down cards already dealt, newest last: the pile shows how many have gone by (up to N).
  const gone = phase === 'gap' || phase === 'introGap' ? shown + 1 : shown;
  const behind = playing ? Math.min(state.n, gone) : 0;

  let stage;
  if (won && summary) {
    const fan = state.cards.slice(-FAN);
    stage = (
      <span className="cb-done">
        <span className="cb-fan" aria-hidden>
          {fan.map((c, i) => (
            <CardFace key={i} card={c} className="cb-fan-card" style={{ '--i': i, '--k': i - (fan.length - 1) / 2 } as CSSProperties} />
          ))}
        </span>
        <strong>Done!</strong>
        <span className="muted small">
          {summary.correct}/{summary.answered} right · {summary.accuracy}% · best streak {summary.bestStreak}
        </span>
      </span>
    );
  } else if (!started) {
    stage = <span className="cb-ready">READY</span>;
  } else if (phase === 'gap' || phase === 'introGap') {
    stage = flash && phase === 'gap' ? (
      <span className={`cb-feedback is-${flash.kind}`} key={flash.key}>
        {flash.kind === 'correct' ? '✓ Right' : `✗ It was ${labelOf(flash.expected, four)}`}
      </span>
    ) : null;
  } else {
    stage = (
      <span className="cb-card-wrap">
        <span className="cb-deal" key={shown}>
          <CardFace card={state.cards[shown]} />
        </span>
        {phase === 'intro' && (
          <span className="cb-caption">
            Remember this one ({shown + 1} of {state.n})
          </span>
        )}
      </span>
    );
  }

  return (
    <div className={`cb-board${won ? ' is-won' : ''}`}>
      <div className="cb-top">
        <span className="qm-chip">{state.n}-back</span>
        <div className="cb-progress" aria-hidden>
          <span style={{ '--p': won ? 1 : done / total } as CSSProperties} />
        </div>
        <span className="cb-count muted small">{won ? 'Done' : `Card ${Math.min(done + 1, total)}/${total}`}</span>
      </div>
      <p className="cb-legend">{question(state)}</p>
      <div className="cb-stage">
        <div className="cb-pile" aria-hidden>
          {Array.from({ length: behind }, (_, i) => (
            <span key={gone - behind + i} className="cb-back" style={{ '--i': i } as CSSProperties} />
          ))}
        </div>
        {flash && !won && <span className={`cb-flash flash-${flash.kind}`} key={flash.key} aria-hidden />}
        <div className="cb-inner" aria-live="polite">
          {stage}
        </div>
      </div>
      <div className={`cb-answers${four ? ' is-four' : ''}`} role="group" aria-label="Answer">
        {options.map((id, i) => {
          const mark = flash && phase === 'gap' ? (id === flash.expected ? ' is-answer' : id === flash.said ? ' is-wrong' : '') : '';
          return (
            <button
              key={id}
              type="button"
              className={`cb-answer is-${id}${mark}`}
              disabled={!playing || phase !== 'stim' || currentIndex(state) !== shown}
              aria-label={`${labelOf(id, four)} (${keyHint(id, i, four)})`}
              style={{ '--i': i } as CSSProperties}
              onPointerDown={(e) => {
                if (e.button !== 0) return;
                e.preventDefault();
                onAnswer(id);
              }}
              onKeyDown={(e) => {
                if (e.repeat) return;
                if (e.key === 'Enter' || e.key === ' ') {
                  e.preventDefault();
                  onAnswer(id);
                }
              }}
            >
              <span className="cb-answer-label">{labelOf(id, four)}</span>
              <kbd aria-hidden>{keyHint(id, i, four)}</kbd>
            </button>
          );
        })}
      </div>
      <div className="cb-strip" aria-hidden>
        {strip.map((a, i) => (
          <span key={done - strip.length + i} className={a.correct ? 'is-correct' : 'is-wrong'} style={{ '--i': i } as CSSProperties} />
        ))}
      </div>
      <p className="cb-hint muted small">
        {four ? 'Keys 1 Neither · 2 Suit · 3 Rank · 4 Both.' : '← or F No · → or J Match.'}{' '}
        {state.n === 1 ? 'Compare with the card just before.' : `Compare with the card ${state.n} back, not the one just before.`}
      </p>
    </div>
  );
}
