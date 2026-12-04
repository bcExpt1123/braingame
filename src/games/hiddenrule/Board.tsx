import type { CSSProperties } from 'react';
import { CardView } from './CardView';
import { cardText, currentCard, type Card, type HiddenRuleState, type HiddenRuleSummary } from './engine';

/** The card just sorted: where it went and whether it was right. */
export interface Feedback {
  key: number;
  correct: boolean;
  card: Card;
  /** Sort number, so the same result can replay. */
  id: number;
}

interface Props {
  state: HiddenRuleState;
  keys: Card[];
  started: boolean;
  won: boolean;
  feedback: Feedback | null;
  summary: HiddenRuleSummary | null;
  onSort: (key: number) => void;
}

export function Board({ state, keys, started, won, feedback, summary, onSort }: Props) {
  const card = currentCard(state);
  const playing = started && !won;
  const sorted = state.sorts.length;
  return (
    <div className={`hr-board${won ? ' is-won' : ''}`}>
      <div className="hr-progress" aria-hidden>
        <span style={{ '--p': sorted / state.deck.length } as CSSProperties} />
      </div>
      <div className="hr-draw">
        {won && summary ? (
          <span className="hr-done">
            <strong>Done!</strong>
            <span className="muted small">
              {summary.categories} {summary.categories === 1 ? 'rule' : 'rules'} worked out · {summary.accuracy}% right
              {summary.perseverative ? ` · ${summary.perseverative} by the old rule` : ''}
            </span>
          </span>
        ) : !started ? (
          <span className="hr-ready">READY</span>
        ) : feedback ? (
          <span key={`f${feedback.id}`} className={`hr-verdict ${feedback.correct ? 'is-right' : 'is-wrong'}`} role="status">
            {feedback.correct ? '✓ Right' : '✗ Wrong'}
          </span>
        ) : card ? (
          <CardView key={`c${sorted}`} card={card} className="is-current" />
        ) : null}
      </div>
      <p className="hr-legend">
        {playing ? (
          <>
            Which key card does it go under? <span className="muted">The rule is hidden and changes without warning.</span>
          </>
        ) : (
          'Sort each card under a key card by the hidden rule.'
        )}
      </p>
      <div className="hr-keys" role="group" aria-label="Key cards">
        {keys.map((k, i) => {
          const landed = feedback && feedback.key === i ? feedback : null;
          return (
            <button
              key={i}
              type="button"
              className={`hr-key${landed ? (landed.correct ? ' got-right' : ' got-wrong') : ''}`}
              disabled={!playing}
              aria-label={`Key ${i + 1}: ${cardText(k)}`}
              onClick={() => onSort(i)}
            >
              <span className="hr-keynum" aria-hidden>
                {i + 1}
              </span>
              <CardView card={k} />
              {/* Keyed inside the button, so the sorted card drops in without the button losing focus. */}
              {landed && <CardView key={landed.id} card={landed.card} className="is-landed" />}
            </button>
          );
        })}
      </div>
      <div className="hr-strip" aria-hidden>
        {state.deck.map((_, i) => {
          const s = state.sorts[i];
          // "Old rule" is only marked at the end: during play it would tell you the rule had changed.
          return <span key={i} className={s ? (s.correct ? 'is-right' : won && s.perseverative ? 'is-old' : 'is-wrong') : undefined} style={{ '--i': i } as CSSProperties} />;
        })}
      </div>
      <p className="hr-hint muted small">Tap a key card or press 1–4. Green: right · red: wrong{won ? ' · amber: sorted by the old rule' : ''}.</p>
    </div>
  );
}
