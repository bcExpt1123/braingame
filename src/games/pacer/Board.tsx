import { useEffect, useRef, type CSSProperties, type RefObject } from 'react';
import { currentPassage, summarize, type Cursor, type Line, type PacerState } from './engine';
import type { Guide } from './settings';

export type Phase = 'ready' | 'read' | 'question' | 'feedback' | 'done';

interface Props {
  state: PacerState;
  phase: Phase;
  guide: Guide;
  lines: Line[];
  cursor: Cursor;
  last: { picked: number; correct: boolean } | null;
  change: { from: number; to: number; right: number; of: number } | null;
  started: boolean;
  paused: boolean;
  won: boolean;
  pageRef: RefObject<HTMLDivElement | null>;
  onStart: () => void;
  onDone: () => void;
  onAnswer: (option: number) => void;
  onNext: () => void;
}

function Page({ lines, cursor, guide, paused }: Pick<Props, 'lines' | 'cursor' | 'guide' | 'paused'>) {
  const curRef = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (guide !== 'free') curRef.current?.scrollIntoView({ block: 'nearest' });
  }, [cursor.line, guide]);
  return (
    <div className={`rp-text is-${guide}${paused ? ' is-paused' : ''}`}>
      {lines.map((l, li) => {
        const state = guide === 'free' ? '' : li < cursor.line ? ' is-read' : li === cursor.line ? ' is-current' : '';
        return (
          <div key={li} ref={li === cursor.line ? curRef : undefined} className={`rp-line${state}${l.paraStart ? ' is-para' : ''}`}>
            {l.words.map((w, wi) => {
              const ws = li === cursor.line && guide !== 'free' ? (wi < cursor.word ? ' is-read' : wi === cursor.word ? ' is-now' : '') : '';
              return (
                <span key={wi} className={`rp-word${ws}`}>
                  {w}
                  {wi < l.words.length - 1 ? ' ' : ''}
                </span>
              );
            })}
          </div>
        );
      })}
    </div>
  );
}

export function Board(props: Props) {
  const { state, phase, guide, lines, cursor, last, change, started, paused, won, pageRef, onStart, onDone, onAnswer, onNext } = props;
  const nextRef = useRef<HTMLButtonElement>(null);
  useEffect(() => {
    if (phase === 'feedback') nextRef.current?.focus({ preventScroll: true });
  }, [phase]);

  const p = currentPassage(state);
  const sum = summarize(state.results);
  const qi = phase === 'feedback' ? state.picks.length - 1 : state.picks.length;
  const q = p?.questions[qi];
  const n = Math.min(state.results.length + 1, state.passages.length);

  if (!state.passages.length) return <div className="rp-board">No passages for these settings.</div>;

  return (
    <div className={`rp-board${won ? ' is-won' : ''}`}>
      <div className="rp-top">
        <span className="qm-chip">Passage {n}/{state.passages.length}</span>
        {guide !== 'free' && <span className="qm-chip">{state.wpm} wpm</span>}
        <span className="qm-chip">✓ {sum.right}</span>
      </div>
      <div className="rp-card" ref={pageRef}>
        {!started && (
          <div className="rp-intro">
            <p>
              {guide === 'free'
                ? 'Read each passage at your own pace and press Done. Then answer three questions.'
                : 'Read along as the guide moves through the passage, line by line. Keep up with it, then answer three questions.'}
            </p>
            <p className="muted small">The passage is hidden while you answer.</p>
          </div>
        )}
        {started && !won && phase === 'ready' && p && (
          <div className="rp-ready">
            <p className="muted small">Passage {n} of {state.passages.length}</p>
            <h3 className="rp-title">{p.title}</h3>
            {change && (
              <p className={`rp-change${change.to > change.from ? ' is-up' : change.to < change.from ? ' is-down' : ''}`}>
                {change.right}/{change.of} right ·{' '}
                {change.to > change.from ? `faster: ${change.from} → ${change.to} wpm` : change.to < change.from ? `slower: ${change.from} → ${change.to} wpm` : `same speed: ${change.to} wpm`}
              </p>
            )}
            {guide !== 'free' && !change && <p className="rp-change">{state.wpm} wpm</p>}
            <button type="button" className="btn primary" onClick={onStart}>
              {guide === 'free' ? 'Show the passage' : 'Start reading'}
            </button>
          </div>
        )}
        {started && !won && phase === 'read' && (
          <div className="rp-reading">
            <Page lines={lines} cursor={cursor} guide={guide} paused={paused} />
            {guide === 'free' && (
              <div className="rp-actions">
                <button type="button" className="btn primary" onClick={onDone}>
                  Done
                </button>
              </div>
            )}
          </div>
        )}
        {started && !won && (phase === 'question' || phase === 'feedback') && p && q && (
          <div className="rp-question" key={`${state.results.length}-${qi}`}>
            <p className="muted small">
              {p.title} · question {qi + 1} of {p.questions.length}
            </p>
            <h3 className="rp-q">{q.q}</h3>
            <ol className="rp-options">
              {q.options.map((opt, i) => {
                const mark = phase === 'feedback' && last ? (i === q.answer ? ' is-right' : i === last.picked ? ' is-wrong' : ' is-dim') : '';
                return (
                  <li key={i}>
                    <button type="button" className={`rp-option${mark}`} aria-disabled={phase !== 'question'} onClick={() => onAnswer(i)}>
                      <span className="rp-key" aria-hidden>
                        {i + 1}
                      </span>
                      {opt}
                    </button>
                  </li>
                );
              })}
            </ol>
            {phase === 'feedback' && last && (
              <div className={`rp-feedback${last.correct ? ' is-ok' : ' is-bad'}`} aria-live="polite">
                <strong>{last.correct ? '✓ Right.' : '✗ Not quite.'}</strong>
                <button ref={nextRef} type="button" className="btn primary" onClick={onNext}>
                  Next →
                </button>
              </div>
            )}
          </div>
        )}
        {won && (
          <div className="rp-done">
            <div className="qm-done">
              {sum.wpm}
              <small>words per minute · {sum.right}/{sum.questions} right</small>
            </div>
            <ul className="rp-results">
              {state.results.map((r, i) => (
                <li key={i} style={{ '--i': i } as CSSProperties} className={r.right === r.questions ? 'is-perfect' : undefined}>
                  <span>{state.passages[i].title}</span>
                  <span className="rp-bar" aria-hidden>
                    <span style={{ width: `${Math.min(100, (r.wpm / 700) * 100)}%` }} />
                  </span>
                  <span className="qm-chip">{r.wpm} wpm</span>
                  <span className="qm-chip">
                    {r.right}/{r.questions}
                  </span>
                </li>
              ))}
            </ul>
          </div>
        )}
      </div>
      <p className="rp-hint muted small" hidden={won || !started}>
        {phase === 'question'
          ? 'Pick an answer, or press 1–4.'
          : phase === 'ready'
            ? 'Enter: start'
            : phase === 'read'
              ? guide === 'free'
                ? 'Enter: done'
                : 'Keep your eyes on the guide.'
              : 'Enter: go on'}
      </p>
    </div>
  );
}
