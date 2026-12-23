import { useEffect, useRef, type CSSProperties, type FormEvent } from 'react';
import type { Summary, TryResult } from './engine';

export type Phase = 'hold' | 'study' | 'gap' | 'delay' | 'recall' | 'review' | 'done';

interface Props {
  list: string[];
  phase: Phase;
  index: number;
  tryNo: number;
  tries: number;
  sum: { text: string } | null;
  delayLeft: number;
  sumsRight: number;
  sumsDone: number;
  recalled: string[];
  intrusions: string[];
  note: string;
  last: TryResult | null;
  summary: Summary | null;
  onSum: (yes: boolean) => void;
  onWord: (typed: string) => void;
  onDone: () => void;
  onNext: () => void;
}

export function Board({ list, phase, index, tryNo, tries, sum, delayLeft, sumsRight, sumsDone, recalled, intrusions, note, last, summary, onSum, onWord, onDone, onNext }: Props) {
  const input = useRef<HTMLInputElement | null>(null);
  useEffect(() => {
    if (phase === 'recall') input.current?.focus();
  }, [phase]);
  const won = phase === 'done';
  const submit = (e: FormEvent) => {
    e.preventDefault();
    const el = input.current;
    if (!el) return;
    onWord(el.value);
    el.value = '';
  };
  const maxTry = summary ? Math.max(1, ...summary.perTry) : 1;
  return (
    <div className={`wl-board${won ? ' is-won' : ''}`}>
      <div className="wl-top">
        <span className="wl-chip">
          Try {Math.min(tryNo, tries)}/{tries}
        </span>
        <span className="wl-chip">{list.length} words</span>
      </div>
      <div className="wl-stage">
        {phase === 'hold' && <span className="wl-intro">Read the words one at a time. Afterwards, type every word you remember, in any order.</span>}
        {phase === 'study' && (
          <>
            <span className="wl-word" key={index}>
              {list[index]}
            </span>
            <span className="wl-count">
              {index + 1} / {list.length}
            </span>
          </>
        )}
        {phase === 'gap' && <span className="wl-count">{index + 1 < list.length ? '' : 'Done reading'}</span>}
        {phase === 'delay' && sum && (
          <>
            <span className="wl-caption">Quick sums for {Math.ceil(delayLeft / 1000)} s: right or wrong?</span>
            <span className="wl-sum" key={sumsDone}>
              {sum.text}
            </span>
            <span className="wl-count">{sumsDone ? `${sumsRight}/${sumsDone} right` : ''}</span>
          </>
        )}
        {phase === 'recall' && (
          <form className="wl-recall" onSubmit={submit}>
            <label className="wl-caption" htmlFor="wl-input">
              Type a word and press Enter. Any order.
            </label>
            <input id="wl-input" ref={input} className="wl-input" autoComplete="off" autoCapitalize="off" spellCheck={false} enterKeyHint="send" />
            <span className="wl-note" aria-live="polite">
              {note}
            </span>
          </form>
        )}
        {(phase === 'review' || won) && last && (
          <ol className="wl-review" aria-label="The list, in order">
            {list.map((w, i) => (
              <li key={w} className={last.recalled.includes(w) ? 'is-hit' : 'is-miss'} style={{ '--i': i } as CSSProperties}>
                {w}
              </li>
            ))}
          </ol>
        )}
      </div>
      {phase === 'delay' && (
        <div className="wl-answers" role="group" aria-label="Is the sum right?">
          {[false, true].map((yes) => (
            <button key={String(yes)} type="button" className={`wl-answer ${yes ? 'is-yes' : 'is-no'}`} onPointerDown={(e) => e.button === 0 && (e.preventDefault(), onSum(yes))} onKeyDown={(e) => (e.key === 'Enter' || e.key === ' ') && (e.preventDefault(), onSum(yes))}>
              <span aria-hidden>{yes ? '→' : '←'}</span> {yes ? 'Right' : 'Wrong'}
            </button>
          ))}
        </div>
      )}
      {phase === 'recall' && (
        <>
          <div className="wl-chips" aria-label="Your words">
            {recalled.map((w) => (
              <span key={w} className="wl-chip-word is-hit">
                {w}
              </span>
            ))}
            {intrusions.map((w, i) => (
              <span key={`${w}${i}`} className="wl-chip-word is-out" title="Not on the list">
                {w}
              </span>
            ))}
          </div>
          <button type="button" className="btn primary" onClick={onDone}>
            I’m done ({recalled.length} word{recalled.length === 1 ? '' : 's'})
          </button>
        </>
      )}
      {phase === 'review' && last && (
        <div className="wl-feedback">
          <span>
            <strong>{last.recalled.length}</strong> of {list.length} words
            {last.intrusions.length ? ` · ${last.intrusions.length} not on the list (${last.intrusions.join(', ')})` : ''}
          </span>
          <button type="button" className="btn primary" onClick={onNext} autoFocus>
            {tryNo >= tries ? 'See results' : 'Same list again'} <span className="wl-k">(Enter)</span>
          </button>
        </div>
      )}
      {won && summary && (
        <div className="wl-done">
          <strong>Done!</strong>
          <div className="wl-curve" aria-label="Words recalled on each try">
            {summary.perTry.map((n, i) => (
              <span key={i} className="wl-bar" style={{ '--h': n / maxTry, '--i': i } as CSSProperties}>
                <b>{n}</b>
                <small>try {i + 1}</small>
              </span>
            ))}
          </div>
          <ul className="wl-parts" aria-label="Recall by part of the list">
            {summary.parts.map((p, i) => (
              <li key={p.label} className={p.pct === Math.max(...summary.parts.map((x) => x.pct)) ? 'is-best' : undefined} style={{ '--i': i } as CSSProperties}>
                <span className="muted small">{p.label} of the list</span>
                <strong>{p.pct}%</strong>
              </li>
            ))}
          </ul>
        </div>
      )}
      <p className="wl-hint muted small">The same list comes back on each try, in the same order. Small typos count when they can only mean one list word.</p>
    </div>
  );
}
