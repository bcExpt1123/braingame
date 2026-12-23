import { useEffect, useRef, type CSSProperties, type FormEvent } from 'react';
import { PREFIXES, SUFFIXES, type AffixSet } from './affixes';
import { wordPoints, type Check, type RootBuilderSummary } from './engine';

interface Props {
  root: string;
  rootNo: number;
  roots: number;
  affixSet: AffixSet;
  playing: boolean;
  started: boolean;
  between: boolean;
  won: boolean;
  found: readonly { word: string; affixes: number }[];
  possible: number;
  missed: readonly string[];
  last: Check | null;
  lastKey: number;
  timeLeft: number;
  secondsLeft: number;
  summary: RootBuilderSummary | null;
  typed: string;
  onType: (t: string) => void;
  onAffix: (a: string) => void;
  onSubmit: () => void;
  onNext: () => void;
}

const MESSAGE: Record<Check['verdict'], (c: Check) => string> = {
  ok: (c) => `+${wordPoints(c.word, c.affixes.length)} ${c.word} (${c.affixes.join(' ')})`,
  repeat: (c) => `${c.word}: already built`,
  root: () => 'Add at least one prefix or suffix',
  unknown: (c) => `${c.word}: not a word built from this root and set`,
  empty: () => '',
};

export function Board(p: Props) {
  const input = useRef<HTMLInputElement>(null);
  useEffect(() => {
    if (p.playing) input.current?.focus();
  }, [p.playing, p.root]);
  const submit = (e: FormEvent) => {
    e.preventDefault();
    p.onSubmit();
    input.current?.focus();
  };
  const low = p.playing && p.secondsLeft <= 10;
  return (
    <div className={`rb-board${p.won ? ' is-won' : ''}${low ? ' is-low' : ''}`}>
      <div className="rb-top">
        <span className="rb-chip">
          Root {Math.min(p.rootNo, p.roots)} / {p.roots}
        </span>
        <span className="rb-chip">
          {p.found.length} / {p.possible} words
        </span>
        <span className="rb-chip rb-clock">{p.secondsLeft}s</span>
      </div>
      <div className="rb-timebar" aria-hidden>
        <span style={{ '--p': p.timeLeft } as CSSProperties} />
      </div>
      <div className="rb-bench">
        <div className="rb-affixes" role="group" aria-label="Prefixes">
          {PREFIXES[p.affixSet].map((a) => (
            <button key={a} type="button" className="rb-affix is-pre" disabled={!p.playing} onClick={() => p.onAffix(`${a}-`)}>
              {a}-
            </button>
          ))}
        </div>
        <div className="rb-root" aria-label={`Root: ${p.root}`}>
          {p.started ? p.root : '…'}
        </div>
        <div className="rb-affixes" role="group" aria-label="Suffixes">
          {SUFFIXES[p.affixSet].map((a) => (
            <button key={a} type="button" className="rb-affix is-suf" disabled={!p.playing} onClick={() => p.onAffix(`-${a}`)}>
              -{a}
            </button>
          ))}
        </div>
      </div>
      <form className="rb-entry" onSubmit={submit}>
        <input
          ref={input}
          className="rb-input"
          value={p.typed}
          disabled={!p.playing}
          onChange={(e) => p.onType(e.target.value)}
          placeholder={p.playing ? 'type a word, or tap affixes' : ''}
          autoComplete="off"
          autoCapitalize="off"
          autoCorrect="off"
          spellCheck={false}
          aria-label="Word"
          maxLength={20}
        />
        <button type="submit" className="btn primary" disabled={!p.playing}>
          Add
        </button>
        <button type="button" className="btn" disabled={!p.playing} onClick={() => p.onType('')}>
          Clear
        </button>
        <button type="button" className="btn" disabled={!p.playing} onClick={p.onNext} title="Go to the next root now">
          Next
        </button>
      </form>
      <p className={`rb-feedback${p.last ? ` is-${p.last.verdict}` : ''}`} key={p.lastKey} aria-live="polite">
        {p.last ? MESSAGE[p.last.verdict](p.last) : p.started ? '' : 'Build real words from the root with the prefixes and suffixes shown.'}
      </p>
      <div className="rb-found">
        {[...p.found].reverse().map((f, i) => (
          <span key={f.word} className="rb-word" style={{ '--i': i } as CSSProperties}>
            {f.word}
            <small>{wordPoints(f.word, f.affixes)}</small>
          </span>
        ))}
      </div>
      {p.between && p.missed.length > 0 && <p className="rb-missed muted small">Also possible: {p.missed.join(', ')}</p>}
      {p.won && p.summary && (
        <div className="rb-summary">
          <strong>Done!</strong> {p.summary.words} of {p.summary.possible} words ({p.summary.coverage}%) · longest: {p.summary.longest || '—'}
        </div>
      )}
      <p className="rb-hint muted small">Spelling changes are fine: use → usable, happy → happiness, stop → stopped.</p>
    </div>
  );
}
