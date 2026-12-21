import type { CSSProperties } from 'react';
import { CardFace } from './CardFace';
import { cardText, PILES, type CardShiftSummary, type Rule, type Trial } from './engine';

export type Phase = 'card' | 'feedback' | 'gap';

/** The card just answered. */
export interface Feedback {
  /** Pile chosen, or null when time ran out. */
  pile: number | null;
  target: number;
  correct: boolean;
  /** Answer number, so the same result can replay. */
  id: number;
}

interface Props {
  trial: Trial | undefined;
  phase: Phase;
  feedback: Feedback | null;
  /** 1 → 0 through the time to answer. */
  timeLeft: number;
  /** Which card is shown (0-based), so a new card animates in. */
  index: number;
  /** Cards answered so far. */
  done: number;
  total: number;
  started: boolean;
  won: boolean;
  summary: CardShiftSummary | null;
  onSort: (pile: number) => void;
}

const RULE_LABEL: Record<Rule, string> = { shape: 'Shape', color: 'Color', count: 'Count' };

function RuleIcon({ rule }: { rule: Rule }) {
  switch (rule) {
    case 'shape':
      return (
        <svg viewBox="0 0 48 16" aria-hidden className="cs-cue-icon">
          <circle cx="7" cy="8" r="6" />
          <rect x="18" y="2" width="12" height="12" rx="2" />
          <polygon points="41,1.5 47,14.5 35,14.5" />
        </svg>
      );
    case 'color':
      return (
        <svg viewBox="0 0 48 16" aria-hidden className="cs-cue-icon is-color">
          <circle cx="6" cy="8" r="5.5" style={{ fill: 'var(--n1)' }} />
          <circle cx="18" cy="8" r="5.5" style={{ fill: 'var(--n5)' }} />
          <circle cx="30" cy="8" r="5.5" style={{ fill: 'var(--n2)' }} />
          <circle cx="42" cy="8" r="5.5" style={{ fill: 'var(--n4)' }} />
        </svg>
      );
    case 'count':
      return (
        <svg viewBox="0 0 48 16" aria-hidden className="cs-cue-icon">
          <circle cx="4" cy="8" r="3" />
          <circle cx="14" cy="5" r="3" />
          <circle cx="14" cy="11" r="3" />
          <circle cx="26" cy="3" r="2.6" />
          <circle cx="26" cy="13" r="2.6" />
          <circle cx="31" cy="8" r="2.6" />
          <circle cx="39" cy="4" r="2.6" />
          <circle cx="45" cy="4" r="2.6" />
          <circle cx="39" cy="12" r="2.6" />
          <circle cx="45" cy="12" r="2.6" />
        </svg>
      );
  }
}

export function Board({ trial, phase, feedback, timeLeft, index, done, total, started, won, summary, onSort }: Props) {
  const playing = started && !won;
  const showCard = playing && trial && phase !== 'gap';
  return (
    <div className={`cs-board${won ? ' is-won' : ''}`}>
      <div className="cs-progress" aria-hidden>
        <span style={{ '--p': done / total } as CSSProperties} />
      </div>
      <div className="cs-stage">
        {won && summary ? (
          <span className="cs-done">
            <strong>Done!</strong>
            <span className="muted small">
              {summary.accuracy}% right · median {summary.medianRtMs} ms
              {summary.switchCostMs != null ? ` · switch cost ${summary.switchCostMs > 0 ? '+' : ''}${summary.switchCostMs} ms` : ''}
            </span>
          </span>
        ) : !started ? (
          <span className="cs-ready">READY</span>
        ) : showCard ? (
          <>
            <span
              key={`q${index}`}
              className={`cs-cue rule-${trial.rule}${trial.reversed ? ' is-reversed' : ''}`}
              role="status"
              aria-label={`Sort by ${trial.rule}${trial.reversed ? ', reversed: opposite pile' : ''}`}
            >
              {trial.reversed && <span className="cs-rev" aria-hidden>⇄</span>}
              <RuleIcon rule={trial.rule} />
              <span>{RULE_LABEL[trial.rule]}</span>
              {trial.reversed && <span className="cs-rev-word">opposite</span>}
            </span>
            <span className="cs-cardwrap">
              <CardFace key={`c${index}`} card={trial.card} className="is-current" />
              {phase === 'feedback' && feedback && (
                <span key={`f${feedback.id}`} className={`cs-verdict ${feedback.correct ? 'is-right' : 'is-wrong'}`}>
                  {feedback.correct ? '✓' : feedback.pile == null ? 'Too slow' : '✗'}
                </span>
              )}
            </span>
            <span className="cs-timer" aria-hidden>
              <span style={{ '--p': phase === 'card' ? timeLeft : 0 } as CSSProperties} />
            </span>
          </>
        ) : null}
      </div>
      <div className="cs-piles" role="group" aria-label="Piles">
        {PILES.map((p, i) => {
          const cls = ['cs-pile'];
          if (phase === 'feedback' && feedback && playing) {
            if (feedback.pile === i) cls.push(feedback.correct ? 'got-right' : 'got-wrong');
            else if (!feedback.correct && feedback.target === i) cls.push('was-target');
          }
          return (
            <button key={i} type="button" className={cls.join(' ')} style={{ '--i': i } as CSSProperties} disabled={!playing} aria-label={`Pile ${i + 1}: ${cardText(p)}`} onClick={() => onSort(i)}>
              <span className="cs-pilenum" aria-hidden>
                {i + 1}
              </span>
              <CardFace card={p} />
            </button>
          );
        })}
      </div>
      <p className="cs-hint muted small">
        Match the card to a pile by the cue: shape, color or count. Striped cue with ⇄: use the opposite pile (1 ↔ 4, 2 ↔ 3). Tap a pile or press 1–4.
      </p>
    </div>
  );
}
