import type { CSSProperties } from 'react';
import type { Half, Trial, TrialResult, TwoRulesState, TwoRulesSummary } from './engine';

/** Feedback for the last card, with a key so the same kind can flash twice in a row. */
export interface Flash {
  kind: TrialResult;
  key: number;
}

interface Props {
  state: TwoRulesState;
  started: boolean;
  won: boolean;
  /** The card on screen, or null during the gap. */
  trial: Trial | null;
  flash: Flash | null;
  streak: number;
  /** 1 → 0 for a timed round; null for a round of cards. */
  timeLeft: number | null;
  secondsLeft: number;
  summary: TwoRulesSummary | null;
  onAnswer: (yes: boolean) => void;
}

const FLASH_TEXT: Record<TrialResult, string> = { correct: 'Right', wrong: 'Wrong', miss: 'Too slow' };
const HALVES: { half: Half; question: string }[] = [
  { half: 'top', question: 'Number even?' },
  { half: 'bottom', question: 'Letter a vowel?' },
];
const STRIP_MAX = 48;

export function Board({ state, started, won, trial, flash, streak, timeLeft, secondsLeft, summary, onAnswer }: Props) {
  const answered = state.responses.length;
  const playing = started && !won;
  const low = playing && timeLeft != null && secondsLeft <= 10;
  const from = Math.max(0, answered - (state.fixedLength ? state.trials.length : STRIP_MAX));
  const stripCount = state.fixedLength ? state.trials.length : Math.min(answered, STRIP_MAX);
  return (
    <div className={`tr-board${won ? ' is-won' : ''}${low ? ' is-low' : ''}`}>
      <div className="tr-top">
        <span className={`tr-chip${streak >= 3 ? ' is-hot' : ''}`} key={streak >= 3 ? streak : 0}>
          {streak >= 3 ? `🔥 ${streak} in a row` : `Streak ${streak}`}
        </span>
        {timeLeft != null && (
          <span className="tr-chip tr-clock" aria-label={`${secondsLeft} seconds left`}>
            {secondsLeft}s
          </span>
        )}
      </div>
      <div className="tr-bar" aria-hidden>
        <span style={{ '--p': timeLeft ?? answered / state.trials.length } as CSSProperties} />
      </div>
      <div className="tr-stage">
        {won && summary ? (
          <span className="tr-done">
            <strong>Done!</strong>
            <span className="muted small">
              {summary.accuracy}% right
              {summary.switchRtMs && summary.repeatRtMs
                ? ` · ${Math.abs(summary.switchCostMs)} ms ${summary.switchCostMs >= 0 ? 'slower' : 'faster'} just after the rule changed`
                : ''}
            </span>
          </span>
        ) : (
          HALVES.map(({ half, question }) => (
            <div key={half} className={`tr-half is-${half}${trial?.half === half ? ' is-active' : ''}`}>
              <span className="tr-question">{question}</span>
              {!started && half === 'top' && <span className="tr-ready">READY</span>}
              {trial?.half === half && (
                <span key={answered} className="tr-card" role="img" aria-label={`${trial.letter} ${trial.number}, ${question}`}>
                  <span className="tr-letter">{trial.letter}</span>
                  <span className="tr-number">{trial.number}</span>
                </span>
              )}
            </div>
          ))
        )}
        {flash && !won && <span className={`tr-flash is-${flash.kind}`} key={flash.key} aria-hidden />}
        {flash && !won && (
          <span className={`tr-feedback is-${flash.kind}`} key={`t${flash.key}`}>
            {FLASH_TEXT[flash.kind]}
          </span>
        )}
      </div>
      <div className="tr-answers" role="group" aria-label="Answer">
        {[false, true].map((yes) => (
          <button
            key={String(yes)}
            type="button"
            className={`tr-answer ${yes ? 'is-yes' : 'is-no'}`}
            disabled={!playing}
            aria-label={yes ? 'Yes (right arrow)' : 'No (left arrow)'}
            onPointerDown={(e) => {
              // Pointer-down: a reaction-time game can't wait for click. Only the main button answers.
              if (e.button !== 0) return;
              e.preventDefault();
              onAnswer(yes);
            }}
            onKeyDown={(e) => {
              if (e.repeat) return;
              if (e.key === 'Enter' || e.key === ' ') {
                e.preventDefault();
                onAnswer(yes);
              }
            }}
          >
            <span aria-hidden>{yes ? '→' : '←'}</span> {yes ? 'Yes' : 'No'}
          </button>
        ))}
      </div>
      <div className="tr-strip" aria-hidden>
        {Array.from({ length: stripCount }, (_, k) => {
          const i = from + k;
          const r = state.responses[i];
          // Only answered cards say whether the rule switched; marking the rest would give the order away.
          return <span key={i} className={r ? `is-${r.result}${state.trials[i].switched ? ' is-switch' : ''}` : undefined} style={{ '--i': k } as CSSProperties} />;
        })}
      </div>
      <p className="tr-hint muted small">← No · → Yes. Top half: is the number even? Bottom half: is the letter a vowel (A, E, U)?</p>
    </div>
  );
}
