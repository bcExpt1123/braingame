import { useEffect, useRef, useState, type CSSProperties, type FormEvent } from 'react';
import { splitWords, summarize, normWord, type PhraseFlashState, type TrialRecord } from './engine';
import { MAX_WORDS } from './phrases';

/** hold: not started, or paused before the answer (the trial is replayed). */
export type Phase = 'hold' | 'fix' | 'flash' | 'mask' | 'answer' | 'feedback' | 'done';

interface Props {
  state: PhraseFlashState;
  phase: Phase;
  mask: string;
  last: { record: TrialRecord; picked: number; options: string[]; answer: number } | null;
  started: boolean;
  won: boolean;
  onRespond: (response: number | string) => void;
}

const plural = (n: number, w: string) => `${n} ${w}${n === 1 ? '' : 's'}`;

/** The typed answer with each word marked right or wrong. */
function TypedWords({ record }: { record: TrialRecord }) {
  const target = new Set(splitWords(record.phrase).map(normWord));
  const words = splitWords(record.response);
  if (!words.length) return <span className="muted">(nothing typed)</span>;
  return (
    <>
      {words.map((w, i) => (
        <span key={i} className={target.has(normWord(w)) ? 'pf-w-ok' : 'pf-w-bad'}>
          {w}{' '}
        </span>
      ))}
    </>
  );
}

export function Board({ state, phase, mask, last, started, won, onRespond }: Props) {
  const [typed, setTyped] = useState('');
  const inputRef = useRef<HTMLInputElement>(null);
  const trial = state.trial;
  const sum = summarize(state.records);

  useEffect(() => {
    if (phase === 'answer' && state.mode === 'type') {
      setTyped('');
      inputRef.current?.focus({ preventScroll: true });
    }
  }, [phase, state.mode]);

  const submit = (e: FormEvent) => {
    e.preventDefault();
    if (phase === 'answer') onRespond(typed);
  };

  const options = phase === 'feedback' && last ? last.options : (trial?.options ?? []);
  const showOptions = state.mode === 'pick' && (phase === 'answer' || phase === 'feedback');

  return (
    <div className={`pf-board${won ? ' is-won' : ''}`}>
      <div className="pf-top">
        <span className="qm-chip">
          Trial {Math.min(state.records.length + (trial && !won ? 1 : 0), state.total)}/{state.total}
        </span>
        <span className="qm-chip">{plural(trial?.words ?? state.level.length, 'word')}</span>
        <span className="qm-chip">{trial?.flashMs ?? state.level.flashMs} ms</span>
        <span className="qm-chip">{sum.points} pts</span>
      </div>

      <div className={`pf-stage is-${phase}`} aria-live="off">
        {!started && (
          <div className="pf-intro">
            <p>A phrase flashes for a moment, then a mask covers it. {state.mode === 'pick' ? 'Pick the phrase you saw.' : 'Type the phrase you saw.'}</p>
            <p className="muted small">Look at the + in the middle; the phrase appears there.</p>
          </div>
        )}
        {started && phase === 'hold' && !won && <p className="muted">Paused: the trial starts again with a new phrase.</p>}
        {phase === 'fix' && <span className="pf-fix">+</span>}
        {phase === 'flash' && trial && <span className="pf-phrase">{trial.phrase}</span>}
        {(phase === 'mask' || phase === 'answer') && <span className="pf-phrase pf-mask">{mask}</span>}
        {phase === 'feedback' && last && (
          <div className={`pf-feedback${last.record.correct ? ' is-ok' : ' is-bad'}`}>
            <span className="pf-mark">{last.record.correct ? '✓' : '✗'}</span>
            <span className="pf-phrase pf-reveal">{last.record.phrase}</span>
            {state.mode === 'type' && !last.record.correct && (
              <span className="pf-typed small">
                You typed: <TypedWords record={last.record} /> · {last.record.wordsRight}/{last.record.words} words
              </span>
            )}
            {last.record.points > 0 && <span className="pf-points">+{last.record.points}</span>}
          </div>
        )}
        {won && (
          <div className="pf-done">
            <div className="qm-done">
              {sum.correct}/{sum.trials}
              <small>phrases read right · {sum.wordsRight} words</small>
            </div>
            <ol className="pf-track" aria-label="Words in each phrase">
              {state.records.map((r, i) => (
                <li
                  key={i}
                  className={r.correct ? 'is-ok' : 'is-bad'}
                  style={{ '--i': i, '--h': r.words / MAX_WORDS } as CSSProperties}
                  title={`${r.phrase} · ${r.flashMs} ms`}
                />
              ))}
            </ol>
            <p className="muted small">
              Longest phrase read right: {sum.longest ? plural(sum.longest, 'word') : '—'}{sum.correct ? ` · shortest flash read right: ${sum.fastestMs} ms` : ''}
            </p>
          </div>
        )}
      </div>

      {showOptions && (
        <ol className="pf-options">
          {options.map((opt, i) => {
            const mark = phase === 'feedback' && last ? (i === last.answer ? ' is-right' : i === last.picked ? ' is-wrong' : ' is-dim') : '';
            return (
              <li key={`${opt}-${i}`}>
                <button type="button" className={`pf-option${mark}`} aria-disabled={phase !== 'answer'} onClick={() => onRespond(i)}>
                  <span className="pf-key" aria-hidden>
                    {i + 1}
                  </span>
                  {opt}
                </button>
              </li>
            );
          })}
        </ol>
      )}
      {state.mode === 'type' && started && !won && (
        <form className="pf-type" onSubmit={submit}>
          <input
            ref={inputRef}
            type="text"
            value={typed}
            onChange={(e) => setTyped(e.target.value)}
            disabled={phase !== 'answer'}
            placeholder={phase === 'answer' ? 'Type the phrase and press Enter' : ''}
            autoComplete="off"
            autoCorrect="off"
            autoCapitalize="off"
            spellCheck={false}
            aria-label="The phrase you saw"
          />
          <button type="submit" className="btn primary" disabled={phase !== 'answer'}>
            OK
          </button>
        </form>
      )}
      <p className="pf-hint muted small" hidden={won || !started}>
        {state.mode === 'pick' ? 'Pick a phrase, or press 1–4.' : 'Case and punctuation don’t matter.'}
      </p>
    </div>
  );
}
