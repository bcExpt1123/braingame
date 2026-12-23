import type { CSSProperties } from 'react';
import { LETTERS, SUM_TARGET, type SetPlan, type SetResult, type Summary } from './engine';

export type Phase = 'hold' | 'sum' | 'letter' | 'recall' | 'feedback' | 'done';

interface Props {
  plan: SetPlan;
  phase: Phase;
  /** Index of the sum / letter on screen within the set. */
  step: number;
  setNo: number;
  sets: number;
  /** 1 → 0 while a sum is up. */
  sumLeft: number;
  /** Mark for the last sum: right, wrong or too slow. */
  sumMark: 'right' | 'wrong' | 'slow' | null;
  recalled: (string | null)[];
  result: SetResult | null;
  nextSize: number;
  summary: Summary | null;
  onSum: (yes: boolean) => void;
  onLetter: (l: string | null) => void;
  onBack: () => void;
  onSubmit: () => void;
  onNext: () => void;
}

export function Board({ plan, phase, step, setNo, sets, sumLeft, sumMark, recalled, result, nextSize, summary, onSum, onLetter, onBack, onSubmit, onNext }: Props) {
  const won = phase === 'done';
  const full = recalled.length >= plan.size;
  return (
    <div className={`sml-board${won ? ' is-won' : ''}`}>
      <div className="sml-top">
        <span className="sml-chip">
          Set {Math.min(setNo, sets)}/{sets} · {plan.size} letters
        </span>
        <span className="sml-dots" aria-label={`Step ${Math.min(step + 1, plan.size)} of ${plan.size}`}>
          {Array.from({ length: plan.size }, (_, i) => (
            <span key={i} className={i < step || phase === 'recall' || phase === 'feedback' ? 'is-done' : i === step && (phase === 'sum' || phase === 'letter') ? 'is-now' : undefined} />
          ))}
        </span>
      </div>
      <div className={`sml-stage${sumMark ? ` mark-${sumMark}` : ''}`} key={`${setNo}-${step}-${phase === 'letter' ? 'l' : 's'}`}>
        {phase === 'hold' && <span className="sml-intro">Check each sum, then remember the letter after it. At the end of the set, recall the letters in order.</span>}
        {phase === 'sum' && (
          <>
            <span className="sml-sum">{plan.sums[step].text}</span>
            <span className="sml-timer" aria-hidden>
              <span style={{ '--p': sumLeft } as CSSProperties} />
            </span>
          </>
        )}
        {phase === 'letter' && (
          <>
            <span className="sml-letter">{plan.letters[step]}</span>
            {sumMark && <span className={`sml-mark is-${sumMark}`}>{sumMark === 'right' ? 'Sum right' : sumMark === 'wrong' ? 'Sum wrong' : 'Too slow'}</span>}
          </>
        )}
        {(phase === 'recall' || phase === 'feedback') && (
          <div className="sml-slots" style={{ '--n': plan.size } as CSSProperties}>
            {Array.from({ length: plan.size }, (_, i) => {
              const got = recalled[i];
              const cls = phase === 'feedback' ? (got === plan.letters[i] ? 'is-right' : 'is-wrong') : i === recalled.length ? 'is-next' : '';
              return (
                <span key={i} className={`sml-slot ${cls}`} style={{ '--i': i } as CSSProperties}>
                  <span>{got === undefined ? '' : got ?? '–'}</span>
                  {phase === 'feedback' && got !== plan.letters[i] && <small>{plan.letters[i]}</small>}
                </span>
              );
            })}
          </div>
        )}
        {won && summary && (
          <span className="sml-done">
            <strong>Done!</strong>
            <span className="small">
              {summary.lettersRight} of {summary.letters} letters in place · sums {summary.sumAccuracy}% · longest perfect set {summary.bestSpan || '—'}
            </span>
          </span>
        )}
      </div>
      {phase === 'sum' && (
        <div className="sml-answers" role="group" aria-label="Is the sum right?">
          {[false, true].map((yes) => (
            <button
              key={String(yes)}
              type="button"
              className={`sml-answer ${yes ? 'is-yes' : 'is-no'}`}
              onPointerDown={(e) => {
                if (e.button !== 0) return;
                e.preventDefault();
                onSum(yes);
              }}
              onKeyDown={(e) => (e.key === 'Enter' || e.key === ' ') && (e.preventDefault(), onSum(yes))}
            >
              <span aria-hidden>{yes ? '→' : '←'}</span> {yes ? 'Right' : 'Wrong'}
            </button>
          ))}
        </div>
      )}
      {phase === 'recall' && (
        <>
          <div className="sml-keys" role="group" aria-label="Letters">
            {LETTERS.map((l) => (
              <button key={l} type="button" className="btn sml-key" disabled={full} onClick={() => onLetter(l)}>
                {l}
              </button>
            ))}
          </div>
          <div className="sml-actions">
            <button type="button" className="btn" disabled={full} onClick={() => onLetter(null)}>
              Don’t know <span className="sml-k">(Space)</span>
            </button>
            <button type="button" className="btn" disabled={!recalled.length} onClick={onBack}>
              ⌫ Back
            </button>
            <button type="button" className="btn primary" disabled={!full} onClick={onSubmit}>
              Done <span className="sml-k">(Enter)</span>
            </button>
          </div>
        </>
      )}
      {phase === 'feedback' && result && (
        <div className="sml-feedback">
          <span>
            <strong>{result.right}</strong> of {result.size} in place · sums {result.sumsRight}/{result.size}
            {result.factor < 1 ? ` (under ${SUM_TARGET * 100}%: letters ×${result.factor})` : ''} · <strong>+{result.points}</strong>
          </span>
          <span className="muted small">{setNo >= sets ? '' : nextSize > result.size ? `Next set: ${nextSize} letters (one more).` : nextSize < result.size ? `Next set: ${nextSize} letters (one fewer).` : `Next set: ${nextSize} letters again.`}</span>
          <button type="button" className="btn primary" onClick={onNext} autoFocus>
            {setNo >= sets ? 'See results' : 'Next set'} <span className="sml-k">(Enter)</span>
          </button>
        </div>
      )}
      {!won && (
        <p className="sml-hint muted small">
          {phase === 'recall' ? 'Type or tap the letters in the order they came. Space for one you don’t know, Backspace to go back.' : 'Sums: ← wrong, → right. Keep the letters in order in your head.'}
        </p>
      )}
    </div>
  );
}
