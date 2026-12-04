import { useRef, type CSSProperties, type PointerEvent } from 'react';
import { missedWords, pathWord, sortWords, summarize, type LetterGrabState, type SubmitResult } from './engine';

/** What happened to the last word sent, with a key so the same kind can show twice in a row. */
export interface Feedback {
  result: SubmitResult | 'not_in_grid';
  word: string;
  points: number;
  path: number[];
  key: number;
}

interface Props {
  state: LetterGrabState;
  path: number[];
  typed: string;
  started: boolean;
  won: boolean;
  feedback: Feedback | null;
  timeLeft: number;
  secondsLeft: number;
  /** False when the press is ignored (another pointer is already pressing, or the game isn't running). */
  onPressStart: (pointerId: number, cell: number) => boolean;
  onPressMove: (pointerId: number, cell: number) => void;
  onPressEnd: (pointerId: number, cancelled: boolean) => void;
  onSend: () => void;
  onClear: () => void;
}

/** While dragging, a letter is picked only near its middle, so diagonal moves don't clip a side letter. */
const HIT_RADIUS = 0.42;

function message(f: Feedback, minLength: number): string {
  const w = f.word.toUpperCase();
  switch (f.result) {
    case 'found':
      return `+${f.points} ${w}`;
    case 'repeat':
      return `${w}: already found`;
    case 'short':
      return `${w}: too short (${minLength}+ letters)`;
    case 'unknown':
      return `${w}: not in the word list`;
    case 'not_in_grid':
      return `${w}: can't be traced in the grid`;
    default:
      return '';
  }
}

export function Board({ state, path, typed, started, won, feedback, timeLeft, secondsLeft, onPressStart, onPressMove, onPressEnd, onSend, onClear }: Props) {
  const { size, letters } = state.grid;
  const tiles = useRef<(HTMLSpanElement | null)[]>([]);
  const playing = started && !won;
  const low = playing && secondsLeft <= 10;
  const sum = summarize(state);
  const flashCells = feedback && !won ? new Set(feedback.path) : null;
  const flashKind = feedback?.result === 'found' ? 'good' : feedback?.result === 'repeat' ? 'repeat' : 'bad';
  const current = path.length ? pathWord(state.grid, path).toUpperCase() : typed.toUpperCase();

  const hit = (e: PointerEvent, strict: boolean): number | null => {
    let best: number | null = null;
    tiles.current.forEach((el, i) => {
      if (!el) return;
      const r = el.getBoundingClientRect();
      const dx = (e.clientX - (r.left + r.width / 2)) / r.width;
      const dy = (e.clientY - (r.top + r.height / 2)) / r.height;
      if (strict ? Math.hypot(dx, dy) <= HIT_RADIUS : Math.abs(dx) <= 0.5 && Math.abs(dy) <= 0.5) best = i;
    });
    return best;
  };

  const points = path.map((i) => `${(i % size) + 0.5},${Math.floor(i / size) + 0.5}`).join(' ');
  const missed = won ? missedWords(state) : [];
  const found = sortWords(state.found.map((f) => f.word));

  return (
    <div className={`lg-board${won ? ' is-won' : ''}${low ? ' is-low' : ''}`}>
      <div className="lg-top">
        <span className="lg-chip" aria-label={`${sum.found} of ${sum.total} words found`}>
          {sum.found}/{sum.total} words
        </span>
        <span className="lg-chip">{sum.points} pts</span>
        <span className="lg-chip lg-clock" aria-label={`${secondsLeft} seconds left`}>
          {secondsLeft}s
        </span>
      </div>
      <div className="lg-timebar" aria-hidden>
        <span style={{ '--p': timeLeft } as CSSProperties} />
      </div>
      <div className="lg-word" aria-live="polite">
        {current ? (
          <span className="lg-current">{current}</span>
        ) : feedback && !won ? (
          <span key={feedback.key} className={`lg-msg is-${flashKind}`}>
            {message(feedback, state.minLength)}
          </span>
        ) : (
          <span className="muted">{started ? (won ? 'Done!' : 'Drag through letters, or type') : 'READY'}</span>
        )}
      </div>
      <div
        className={`lg-grid${playing ? '' : ' is-idle'}`}
        style={{ '--n': size } as CSSProperties}
        role="grid"
        aria-label={`Letter grid, ${size} by ${size}`}
        onPointerDown={(e) => {
          if (!playing || e.button !== 0) return;
          const cell = hit(e, false);
          if (cell == null) return;
          e.preventDefault();
          if (onPressStart(e.pointerId, cell)) e.currentTarget.setPointerCapture(e.pointerId);
        }}
        onPointerMove={(e) => {
          if (!playing) return;
          const cell = hit(e, true);
          if (cell != null) onPressMove(e.pointerId, cell);
        }}
        onPointerUp={(e) => onPressEnd(e.pointerId, false)}
        onPointerCancel={(e) => onPressEnd(e.pointerId, true)}
      >
        {Array.from({ length: size }, (_, r) => (
          <div key={r} role="row" className="lg-row">
            {Array.from({ length: size }, (_, c) => {
              const i = r * size + c;
              const k = path.indexOf(i);
              const cls = ['lg-tile'];
              if (k >= 0) cls.push(k === path.length - 1 ? 'is-head' : 'is-picked');
              if (flashCells?.has(i) && k < 0) cls.push(`flash-${flashKind}`);
              return (
                <span key={i} role="gridcell" className="lg-cell" style={{ '--i': i } as CSSProperties}>
                  <span
                    ref={(el) => {
                      tiles.current[i] = el;
                    }}
                    className={cls.join(' ')}
                    key={flashCells?.has(i) ? feedback!.key : 0}
                  >
                    {started || won ? letters[i].toUpperCase() : ''}
                  </span>
                </span>
              );
            })}
          </div>
        ))}
        {path.length > 1 && (
          <svg className="lg-line" viewBox={`0 0 ${size} ${size}`} aria-hidden>
            <polyline points={points} />
          </svg>
        )}
      </div>
      <div className="lg-actions">
        <button type="button" className="btn" disabled={!playing || (!path.length && !typed)} onClick={onClear}>
          Clear <span className="muted small">Esc</span>
        </button>
        <button type="button" className="btn primary" disabled={!playing || !path.length} onClick={onSend}>
          Send <span className="small">Enter</span>
        </button>
      </div>
      {won ? (
        <div className="lg-results">
          <p className="lg-results-head">
            <strong>{sum.found === sum.total ? 'Every word found!' : `${sum.found} of ${sum.total} words`}</strong>
            <span className="muted small"> · {sum.coverage}%{sum.longest ? ` · longest ${sum.longest.toUpperCase()}` : ''}</span>
          </p>
          {found.length > 0 && (
            <div className="lg-list">
              {found.map((w, i) => (
                <span key={w} className="lg-pill is-found" style={{ '--i': i } as CSSProperties}>
                  {w}
                </span>
              ))}
            </div>
          )}
          {missed.length > 0 && (
            <>
              <p className="muted small lg-missed-head">Missed ({missed.length}):</p>
              <div className="lg-list">
                {missed.map((w) => (
                  <span key={w} className="lg-pill is-missed">
                    {w}
                  </span>
                ))}
              </div>
            </>
          )}
        </div>
      ) : (
        <div className="lg-list" aria-label="Words found">
          {[...state.found].reverse().map((f) => (
            <span key={f.word} className="lg-pill is-found">
              {f.word}
              <span className="lg-pts">{f.points}</span>
            </span>
          ))}
        </div>
      )}
      <p className="lg-hint muted small">
        Drag through neighboring letters (diagonals too), or tap letters one by one and tap the last again. You can also type a word and press Enter.
      </p>
    </div>
  );
}
