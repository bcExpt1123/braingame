import type { CSSProperties } from 'react';
import type { Flash } from '../tworules/Board';
import { QUADRANTS, quadrantName, RULES, type OverdriveState, type OverdriveSummary, type Trial, type TrialResult } from './engine';

export type { Flash };

interface Props {
  state: OverdriveState;
  started: boolean;
  paused: boolean;
  won: boolean;
  showRules: boolean;
  trial: Trial | null;
  flash: Flash | null;
  streak: number;
  timeLeft: number;
  secondsLeft: number;
  summary: OverdriveSummary | null;
  onAnswer: (yes: boolean) => void;
}

const FLASH_TEXT: Record<TrialResult, string> = { correct: 'Right', wrong: 'Wrong', miss: 'Too slow' };
const STRIP_MAX = 48;

export function Board({ state, started, paused, won, showRules, trial, flash, streak, timeLeft, secondsLeft, summary, onAnswer }: Props) {
  const answered = state.responses.length;
  const playing = started && !won;
  const low = playing && secondsLeft <= 10;
  const stripCount = Math.min(answered, STRIP_MAX);
  const from = answered - stripCount;
  // Hidden rules still show before the start, while paused and at the end.
  const labels = showRules || !started || paused || won;
  return (
    <div className={`tr-board tro-board${won ? ' is-won' : ''}${low ? ' is-low' : ''}`}>
      <div className="tr-top">
        <span className={`tr-chip${streak >= 3 ? ' is-hot' : ''}`} key={streak >= 3 ? streak : 0}>
          {streak >= 3 ? `🔥 ${streak} in a row` : `Streak ${streak}`}
        </span>
        <span className="tr-chip tr-clock" aria-label={`${secondsLeft} seconds left`}>
          {secondsLeft}s
        </span>
      </div>
      <div className="tr-bar" aria-hidden>
        <span style={{ '--p': timeLeft } as CSSProperties} />
      </div>
      {won && summary && (
        <span className="tro-done">
          <strong>Done!</strong>
          <span className="small">
            {summary.accuracy}% right
            {summary.switchRtMs && summary.repeatRtMs ? ` · ${Math.abs(summary.switchCostMs)} ms ${summary.switchCostMs >= 0 ? 'slower' : 'faster'} after a move` : ''}
          </span>
        </span>
      )}
      <div className="tro-stage">
        {QUADRANTS.map((q, i) => {
          const res = summary?.byQuadrant[q];
          return (
            <div key={q} className={`tro-quad is-${q}${trial?.quadrant === q ? ' is-active' : ''}`} style={{ '--i': i } as CSSProperties}>
              <span className={`tro-question${labels ? '' : ' is-hidden'}`}>{labels ? RULES[q].question : '?'}</span>
              {trial?.quadrant === q && (
                <span key={answered} className="tr-card tro-card" role="img" aria-label={`${trial.letter} ${trial.number}, ${quadrantName(q)}`}>
                  <span className="tr-letter">{trial.letter}</span>
                  <span className="tr-number">{trial.number}</span>
                </span>
              )}
              {won && res && (
                <span className="tro-result">
                  <strong>
                    {res.right}/{res.total}
                  </strong>
                </span>
              )}
            </div>
          );
        })}
        {!started && <span className="tro-ready">READY</span>}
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
          return <span key={i} className={`is-${r.result}${state.trials[i].switched ? ' is-switch' : ''}`} style={{ '--i': k } as CSSProperties} />;
        })}
      </div>
      <p className="tr-hint muted small">
        ← No · → Yes. Answer the question of the corner the card lands in. Letters: A, E are vowels; B, D, G, H, R are not.
      </p>
    </div>
  );
}
