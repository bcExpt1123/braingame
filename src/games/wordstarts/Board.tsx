import { useEffect, useRef, type CSSProperties, type FormEvent } from 'react';
import { wordPoints, type Check, type WordStartsSummary } from './engine';

interface Props {
  prefix: string;
  playing: boolean;
  started: boolean;
  won: boolean;
  found: readonly string[];
  last: Check | null;
  lastKey: number;
  minLength: number;
  timeLeft: number;
  secondsLeft: number;
  summary: WordStartsSummary | null;
  missed: readonly string[];
  available: number;
  typed: string;
  onType: (t: string) => void;
  onSubmit: () => void;
}

const MESSAGE: Record<Check['verdict'], (w: string, min: number) => string> = {
  ok: (w) => `+${wordPoints(w)} ${w}`,
  repeat: (w) => `${w}: already found`,
  short: (_w, min) => `Words need ${min}+ letters`,
  unknown: (w) => `${w}: not in the word list`,
  empty: () => '',
};

export function Board({ prefix, playing, started, won, found, last, lastKey, minLength, timeLeft, secondsLeft, summary, missed, available, typed, onType, onSubmit }: Props) {
  const input = useRef<HTMLInputElement>(null);
  useEffect(() => {
    if (playing) input.current?.focus();
  }, [playing]);
  const low = playing && secondsLeft <= 10;
  const submit = (e: FormEvent) => {
    e.preventDefault();
    onSubmit();
    input.current?.focus();
  };
  return (
    <div className={`ws-board${won ? ' is-won' : ''}${low ? ' is-low' : ''}`}>
      <div className="ws-top">
        <span className="ws-chip">{found.length} words</span>
        <span className="ws-chip ws-clock">{secondsLeft}s</span>
      </div>
      <div className="ws-timebar" aria-hidden>
        <span style={{ '--p': timeLeft } as CSSProperties} />
      </div>
      <form className="ws-entry" onSubmit={submit}>
        <span className="ws-prefix" aria-label={`Words starting with ${prefix}`}>
          {started ? prefix.toUpperCase() : '???'}
        </span>
        <input
          ref={input}
          className="ws-input"
          value={typed}
          disabled={!playing}
          onChange={(e) => onType(e.target.value)}
          placeholder={playing ? 'type the rest, then Enter' : ''}
          autoComplete="off"
          autoCapitalize="off"
          autoCorrect="off"
          spellCheck={false}
          aria-label="Rest of the word"
          maxLength={16}
        />
        <button type="submit" className="btn primary" disabled={!playing}>
          Add
        </button>
      </form>
      <p className={`ws-feedback${last ? ` is-${last.verdict}` : ''}`} key={lastKey} aria-live="polite">
        {last ? MESSAGE[last.verdict](last.word, minLength) : started ? '' : `Find words that start with the letters shown, ${minLength} letters or more.`}
      </p>
      <div className="ws-found">
        {found.length === 0 && <span className="muted small">{started ? 'No words yet.' : ''}</span>}
        {[...found].reverse().map((w, i) => (
          <span key={w} className="ws-word" style={{ '--i': i } as CSSProperties}>
            {w}
            <small>{wordPoints(w)}</small>
          </span>
        ))}
      </div>
      {won && summary && (
        <div className="ws-summary">
          <strong>Time!</strong> {summary.words} words · longest: {summary.longest || '—'} · the list has {available} for {prefix.toUpperCase()}
          {missed.length > 0 && <div className="muted small">You could also have had: {missed.join(', ')}</div>}
        </div>
      )}
      <p className="ws-hint muted small">Type the rest of the word and press Enter. Typing the start again is fine too.</p>
    </div>
  );
}
