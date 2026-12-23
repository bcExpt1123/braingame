import { useEffect, useRef, useState, type CSSProperties, type FormEvent } from 'react';
import { itemKey, targetOf, type Item, type Pair, type Progress } from './engine';
import type { AnswerMode } from './settings';
import type { Feedback } from './WordPairsGame';

export type Phase = 'study' | 'test' | 'feedback' | 'review' | 'done';

interface Props {
  phase: Phase;
  pairs: Pair[];
  items: Item[];
  progress: Progress;
  /** The pair on screen while studying or reviewing, else −1. */
  showPair: number;
  showN: number;
  showOf: number;
  cue: string;
  back: boolean;
  answer: AnswerMode;
  options: string[];
  feedback: Feedback | null;
  paused: boolean;
  started: boolean;
  onPick: (word: string) => void;
  onSkip: () => void;
}

/** Two linked rings between the words of a pair. */
function Link({ lit }: { lit?: boolean }) {
  return (
    <svg className={`wp-link${lit ? ' is-lit' : ''}`} viewBox="0 0 40 20" aria-hidden>
      <circle cx="14" cy="10" r="7" />
      <circle cx="26" cy="10" r="7" />
    </svg>
  );
}

function TypeAnswer({ onPick }: { onPick: (w: string) => void }) {
  const [text, setText] = useState('');
  const ref = useRef<HTMLInputElement>(null);
  useEffect(() => ref.current?.focus({ preventScroll: true }), []);
  const submit = (e: FormEvent) => {
    e.preventDefault();
    if (text.trim()) onPick(text);
  };
  return (
    <form className="wp-type" onSubmit={submit}>
      <input ref={ref} value={text} onChange={(e) => setText(e.target.value)} autoComplete="off" autoCapitalize="none" spellCheck={false} aria-label="Partner word" placeholder="Type the partner…" />
      <button type="submit" className="btn primary" disabled={!text.trim()}>
        Answer
      </button>
    </form>
  );
}

export function Board(props: Props) {
  const { phase, pairs, items, progress, showPair, showN, showOf, cue, back, answer, options, feedback, paused, started, onPick, onSkip } = props;
  const won = phase === 'done';
  const pair = showPair >= 0 ? pairs[showPair] : null;

  return (
    <div className={`wp-board${won ? ' is-won' : ''}`}>
      <div className="wp-top">
        <span className="qm-chip">
          {phase === 'study' ? `Study ${showN} / ${showOf}` : phase === 'review' ? `Review ${showN} / ${showOf}` : won ? 'Done' : `Round ${progress.round} · ${progress.queue.length} to go`}
        </span>
      </div>
      <div className={`wp-card${paused ? ' is-paused' : ''}`}>
        {!started && <p className="wp-intro">Study each pair of words. Then you’ll see one word of each pair and find its partner. Missed pairs come back until you know them all.</p>}
        {started && pair && (phase === 'study' || phase === 'review') && (
          <div className="wp-pair" key={`${phase}-${showPair}`}>
            <span className="wp-word">{pair.a}</span>
            <Link lit />
            <span className="wp-word">{pair.b}</span>
            <button type="button" className="btn wp-skip" onClick={onSkip}>
              Next (Enter)
            </button>
          </div>
        )}
        {phase === 'test' && (
          <div className="wp-test" key={`${progress.round}-${progress.queue.length}`}>
            <div className={`wp-pair is-ask${back ? ' is-back' : ''}`}>
              {back ? (
                <>
                  <span className="wp-word is-blank">?</span>
                  <Link />
                  <span className="wp-word">{cue}</span>
                </>
              ) : (
                <>
                  <span className="wp-word">{cue}</span>
                  <Link />
                  <span className="wp-word is-blank">?</span>
                </>
              )}
            </div>
            {answer === 'pick' ? (
              <div className="wp-options">
                {options.map((w, i) => (
                  <button key={w} type="button" className="wp-option" onPointerDown={() => onPick(w)}>
                    <span className="wp-key">{i + 1}</span>
                    {w}
                  </button>
                ))}
              </div>
            ) : (
              <TypeAnswer onPick={onPick} />
            )}
          </div>
        )}
        {phase === 'feedback' && feedback && (
          <div className="wp-test">
            <div className={`wp-pair is-result ${feedback.match === 'wrong' ? 'is-bad' : 'is-ok'}`}>
              <span className="wp-word">{pairs[feedback.item.pair].a}</span>
              <Link lit={feedback.match !== 'wrong'} />
              <span className="wp-word">{pairs[feedback.item.pair].b}</span>
            </div>
            <p className={`wp-verdict ${feedback.match === 'wrong' ? 'is-bad' : 'is-ok'}`} aria-live="polite">
              {feedback.match === 'exact'
                ? '✓ Right'
                : feedback.match === 'close'
                  ? `✓ Close enough: “${targetOf(pairs, feedback.item)}”`
                  : `✗ ${feedback.given ? `Not “${feedback.given}”. ` : ''}${feedback.gaveUp ? 'This pair is done for this game.' : 'It will come back.'}`}
            </p>
          </div>
        )}
        {won && (
          <ul className="wp-recap">
            {pairs.map((p, i) => {
              const ts = items.filter((it) => it.pair === i).map((it) => progress.learned[itemKey(it)] ?? 0);
              const cls = ts.every((t) => t === 1) ? 'is-first' : ts.some((t) => t === 0) ? 'is-never' : 'is-later';
              return (
                <li key={i} className={cls} style={{ '--i': i } as CSSProperties}>
                  <span>{p.a}</span>
                  <Link lit={cls !== 'is-never'} />
                  <span>{p.b}</span>
                  <span className="wp-tries">{ts.map((t) => (t === 1 ? '1st' : t === 0 ? '—' : `${t}th`.replace('2th', '2nd').replace('3th', '3rd'))).join(' · ')}</span>
                </li>
              );
            })}
          </ul>
        )}
      </div>
      <p className="wp-hint muted small" hidden={!started || won}>
        {phase === 'test' ? (answer === 'pick' ? 'Pick the partner, or press 1–4.' : 'Type the partner and press Enter.') : phase === 'feedback' ? 'Enter: go on' : 'Enter: next pair'}
      </p>
    </div>
  );
}
