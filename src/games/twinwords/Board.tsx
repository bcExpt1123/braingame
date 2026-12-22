import type { CSSProperties } from 'react';
import { firstDifference, PAGE_SIZE, type TwinWordsState, type TwinWordsSummary } from './engine';

interface Props {
  state: TwinWordsState;
  started: boolean;
  won: boolean;
  /** 1 → 0 */
  timeLeft: number;
  secondsLeft: number;
  summary: TwinWordsSummary | null;
  onAnswer: (same: boolean) => void;
}

/** The text with the character at `mark` highlighted (a dropped last character has nothing to mark). */
function Item({ text, mark }: { text: string; mark: number }) {
  if (mark < 0 || mark >= text.length) return <span className="tw-item">{text}</span>;
  return (
    <span className="tw-item">
      {text.slice(0, mark)}
      <mark>{text[mark]}</mark>
      {text.slice(mark + 1)}
    </span>
  );
}

export function Board({ state, started, won, timeLeft, secondsLeft, summary, onAnswer }: Props) {
  const n = state.answers.length;
  const playing = started && !won;
  // At the end, stay on the page of the last answer rather than a fresh, untouched one.
  const page = Math.floor((won && n > 0 ? n - 1 : n) / PAGE_SIZE);
  const first = page * PAGE_SIZE;
  const rows = state.rows.slice(first, first + PAGE_SIZE);
  const low = playing && secondsLeft <= 10;
  return (
    <div className={`tw-board${won ? ' is-won' : ''}${low ? ' is-low' : ''}`}>
      <div className="tw-top">
        <span className="tw-chip">Page {page + 1}</span>
        <span className="tw-chip tw-clock" aria-label={`${secondsLeft} seconds left`}>
          {secondsLeft}s
        </span>
      </div>
      <div className="tw-timebar" aria-hidden>
        <span style={{ '--p': timeLeft } as CSSProperties} />
      </div>
      <p className="tw-legend" aria-live="polite">
        {won && summary ? (
          <>
            <strong>Time!</strong> {summary.correct} right · {summary.accuracy}% · {summary.perMinute} a minute
          </>
        ) : (
          <>
            Are the two <strong>exactly</strong> the same?
          </>
        )}
      </p>
      <ol className="tw-page" key={page}>
        {rows.map((row, i) => {
          const a = state.answers[first + i];
          const current = playing && first + i === n;
          const mark = a && !a.correct ? firstDifference(row) : -1;
          const cls = a ? (a.correct ? ' is-right' : ' is-wrong') : current ? ' is-current' : '';
          return (
            <li key={first + i} className={`tw-row${cls}`} aria-current={current || undefined} style={{ '--i': i } as CSSProperties}>
              {started ? (
                <>
                  <Item text={row.left} mark={mark} />
                  <span className="tw-mark" aria-label={a ? (a.said ? 'marked same' : 'marked different') : undefined}>
                    {a ? (a.said ? '=' : '≠') : '·'}
                  </span>
                  <Item text={row.right} mark={mark} />
                </>
              ) : (
                <>
                  <span className="tw-blank" />
                  <span className="tw-mark">·</span>
                  <span className="tw-blank" />
                </>
              )}
            </li>
          );
        })}
      </ol>
      <div className="tw-answers" role="group" aria-label="Answer">
        {[false, true].map((same) => (
          <button
            key={String(same)}
            type="button"
            className={`tw-answer ${same ? 'is-yes' : 'is-no'}`}
            disabled={!playing}
            aria-label={same ? 'Same (right arrow)' : 'Different (left arrow)'}
            onPointerDown={(e) => {
              // Pointer-down: a speed game can't wait for click. Only the main button answers.
              if (e.button !== 0) return;
              e.preventDefault();
              onAnswer(same);
            }}
            onKeyDown={(e) => {
              if (e.repeat) return;
              if (e.key === 'Enter' || e.key === ' ') {
                e.preventDefault();
                onAnswer(same);
              }
            }}
          >
            <span aria-hidden>{same ? '→' : '←'}</span> {same ? 'Same' : 'Different'}
          </button>
        ))}
      </div>
      <p className="tw-hint muted small">← Different · → Same. Compare the two sides: a misspelled pair can still match.</p>
    </div>
  );
}
