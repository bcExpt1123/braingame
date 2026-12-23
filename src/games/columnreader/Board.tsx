import { useEffect, useRef, type CSSProperties } from 'react';
import { currentPassage, summarize, wpmFor, type ColumnState, type Line } from './engine';
import { MAX_WIDTH, widthLabel } from './settings';

export type Phase = 'ready' | 'read' | 'question' | 'feedback' | 'done';

/** Lines on one page of the column; after the last one the next line starts again at the top. */
export const LINES_PER_PAGE = 6;

interface Props {
  state: ColumnState;
  phase: Phase;
  lines: Line[];
  index: number;
  lineMs: number;
  last: { picked: number; correct: boolean } | null;
  change: { from: number; to: number; right: number; of: number } | null;
  started: boolean;
  paused: boolean;
  won: boolean;
  onStart: () => void;
  onAnswer: (option: number) => void;
  onNext: () => void;
}

/**
 * The column: a page of line slots, each with a dot above its middle. The current line is shown in
 * full, lines already read fade, and the slots still to come show only their dot.
 */
function Column({ lines, index, width, paused }: { lines: Line[]; index: number; width: number; paused: boolean }) {
  const cur = Math.max(0, index);
  const page = Math.floor(cur / LINES_PER_PAGE);
  const slots = Array.from({ length: LINES_PER_PAGE }, (_, k) => page * LINES_PER_PAGE + k);
  return (
    <div className={`cr-column${paused ? ' is-paused' : ''}`} style={{ '--w': width } as CSSProperties}>
      {slots.map((li) => {
        const l = lines[li];
        const st = index < 0 || li > index ? 'is-next' : li === index ? 'is-now' : 'is-read';
        return (
          <div key={li} className={`cr-slot ${st}${l?.paraStart ? ' is-para' : ''}${l ? '' : ' is-empty'}`}>
            <span className="cr-dot" aria-hidden />
            <span className="cr-line">{l && st !== 'is-next' ? l.words.join(' ') : ' '}</span>
          </div>
        );
      })}
      {paused && <span className="cr-paused">Paused</span>}
    </div>
  );
}

export function Board(props: Props) {
  const { state, phase, lines, index, lineMs, last, change, started, paused, won, onStart, onAnswer, onNext } = props;
  const nextRef = useRef<HTMLButtonElement>(null);
  useEffect(() => {
    if (phase === 'feedback') nextRef.current?.focus({ preventScroll: true });
  }, [phase]);

  const p = currentPassage(state);
  const sum = summarize(state.results);
  const qi = phase === 'feedback' ? state.picks.length - 1 : state.picks.length;
  const q = p?.questions[qi];
  const n = Math.min(state.results.length + 1, state.passages.length);

  if (!state.passages.length) return <div className="cr-board">No passages for these settings.</div>;

  return (
    <div className={`cr-board${won ? ' is-won' : ''}`}>
      <div className="cr-top">
        <span className="qm-chip">
          Passage {n}/{state.passages.length}
        </span>
        {!won && <span className="qm-chip">{widthLabel(state.width)} a line</span>}
        <span className="qm-chip">✓ {sum.right}</span>
      </div>
      <div className="cr-card">
        {!started && (
          <div className="cr-intro">
            <p>Lines of a passage appear one at a time in a narrow column. Look only at the dot above each line and take in the whole line from there; your eyes move straight down. Then answer three questions.</p>
            <p className="muted small">The passage is shown once. The column widens as you get questions right.</p>
          </div>
        )}
        {started && !won && phase === 'ready' && p && (
          <div className="cr-ready">
            <p className="muted small">
              Passage {n} of {state.passages.length}
            </p>
            <h3 className="cr-title">{p.title}</h3>
            {change ? (
              <p className={`cr-change${change.to > change.from ? ' is-up' : change.to < change.from ? ' is-down' : ''}`}>
                {change.right}/{change.of} right ·{' '}
                {change.to > change.from ? `wider: ${change.from} → ${change.to} words` : change.to < change.from ? `narrower: ${change.from} → ${change.to} words` : `same width: ${widthLabel(change.to)}`}
              </p>
            ) : (
              <p className="cr-change">{widthLabel(state.width)} a line</p>
            )}
            <p className="muted small">
              {(lineMs / 1000).toFixed(1)} s a line · about {wpmFor(state.width, lineMs)} words per minute
            </p>
            <button type="button" className="btn primary" onClick={onStart}>
              Start
            </button>
          </div>
        )}
        {started && !won && phase === 'read' && <Column lines={lines} index={index} width={state.width} paused={paused} />}
        {started && !won && (phase === 'question' || phase === 'feedback') && p && q && (
          <div className="cr-question" key={`${state.results.length}-${qi}`}>
            <p className="muted small">
              {p.title} · question {qi + 1} of {p.questions.length}
            </p>
            <h3 className="cr-q">{q.q}</h3>
            <ol className="cr-options">
              {q.options.map((opt, i) => {
                const mark = phase === 'feedback' && last ? (i === q.answer ? ' is-right' : i === last.picked ? ' is-wrong' : ' is-dim') : '';
                return (
                  <li key={i}>
                    <button type="button" className={`cr-option${mark}`} aria-disabled={phase !== 'question'} onClick={() => onAnswer(i)}>
                      <span className="cr-key" aria-hidden>
                        {i + 1}
                      </span>
                      {opt}
                    </button>
                  </li>
                );
              })}
            </ol>
            {phase === 'feedback' && last && (
              <div className={`cr-feedback${last.correct ? ' is-ok' : ' is-bad'}`} aria-live="polite">
                <strong>{last.correct ? '✓ Right.' : '✗ Not quite.'}</strong>
                <button ref={nextRef} type="button" className="btn primary" onClick={onNext}>
                  Next →
                </button>
              </div>
            )}
          </div>
        )}
        {won && (
          <div className="cr-done">
            <div className="qm-done">
              {sum.width}
              <small>
                words per line on average · {sum.right}/{sum.questions} right
              </small>
            </div>
            <p className="cr-best">
              {sum.topGoodWidth ? `Widest column with good understanding (2 of 3 or better): ${widthLabel(sum.topGoodWidth)}` : 'No passage had 2 of 3 right yet. Try a narrower start.'}
            </p>
            <ul className="cr-results">
              {state.results.map((r, i) => (
                <li key={i} style={{ '--i': i } as CSSProperties} className={r.right === r.questions ? 'is-perfect' : undefined}>
                  <span>{state.passages[i].title}</span>
                  <span className="cr-bar" aria-hidden>
                    <span style={{ width: `${(r.width / MAX_WIDTH) * 100}%` }} />
                  </span>
                  <span className="qm-chip">{widthLabel(r.width)}</span>
                  <span className="qm-chip">
                    {r.right}/{r.questions}
                  </span>
                </li>
              ))}
            </ul>
          </div>
        )}
      </div>
      <p className="cr-hint muted small" hidden={won || !started}>
        {phase === 'question' ? 'Pick an answer, or press 1–4.' : phase === 'ready' ? 'Enter: start' : phase === 'read' ? 'Look only at the dots.' : 'Enter: go on'}
      </p>
    </div>
  );
}
