import { useEffect, useRef, type CSSProperties } from 'react';
import { currentPassage, summarize, type Chunk, type StreamState } from './engine';

export type Phase = 'ready' | 'stream' | 'question' | 'feedback' | 'done';

interface Props {
  state: StreamState;
  phase: Phase;
  chunks: Chunk[];
  index: number;
  last: { picked: number; correct: boolean } | null;
  change: { from: number; to: number; right: number; of: number } | null;
  started: boolean;
  paused: boolean;
  won: boolean;
  onStart: () => void;
  onAnswer: (option: number) => void;
  onNext: () => void;
}

/** The fixed window the words appear in, with two marks above and below its center. */
function Window({ chunks, index, paused }: Pick<Props, 'chunks' | 'index' | 'paused'>) {
  const lead = index < 0;
  const c = chunks[Math.max(0, index)];
  const progress = chunks.length ? Math.max(0, index) / chunks.length : 0;
  return (
    <div className={`ws-window${lead ? ' is-lead' : ''}${paused ? ' is-paused' : ''}`}>
      <span className="ws-mark is-top" aria-hidden />
      <span className="ws-mark is-bottom" aria-hidden />
      <span className="ws-chunk">{paused ? 'Paused' : (c?.words.join(' ') ?? '')}</span>
      <span className="ws-progress" aria-hidden>
        <span style={{ transform: `scaleX(${progress})` }} />
      </span>
    </div>
  );
}

export function Board(props: Props) {
  const { state, phase, chunks, index, last, change, started, paused, won, onStart, onAnswer, onNext } = props;
  const nextRef = useRef<HTMLButtonElement>(null);
  useEffect(() => {
    if (phase === 'feedback') nextRef.current?.focus({ preventScroll: true });
  }, [phase]);

  const p = currentPassage(state);
  const sum = summarize(state.results);
  const qi = phase === 'feedback' ? state.picks.length - 1 : state.picks.length;
  const q = p?.questions[qi];
  const n = Math.min(state.results.length + 1, state.passages.length);
  const maxWpm = Math.max(600, ...state.results.map((r) => r.wpm));

  if (!state.passages.length) return <div className="ws-board">No passages for these settings.</div>;

  return (
    <div className={`ws-board${won ? ' is-won' : ''}`}>
      <div className="ws-top">
        <span className="qm-chip">
          Passage {n}/{state.passages.length}
        </span>
        {!won && <span className="qm-chip">{state.wpm} wpm</span>}
        <span className="qm-chip">✓ {sum.right}</span>
      </div>
      <div className="ws-card">
        {!started && (
          <div className="ws-intro">
            <p>Words appear one after another in the same spot. Keep your eyes between the two marks and read along, then answer three questions.</p>
            <p className="muted small">The passage plays once and is not shown again.</p>
          </div>
        )}
        {started && !won && phase === 'ready' && p && (
          <div className="ws-ready">
            <p className="muted small">
              Passage {n} of {state.passages.length}
            </p>
            <h3 className="ws-title">{p.title}</h3>
            {change ? (
              <p className={`ws-change${change.to > change.from ? ' is-up' : change.to < change.from ? ' is-down' : ''}`}>
                {change.right}/{change.of} right ·{' '}
                {change.to > change.from ? `faster: ${change.from} → ${change.to} wpm` : change.to < change.from ? `slower: ${change.from} → ${change.to} wpm` : `same speed: ${change.to} wpm`}
              </p>
            ) : (
              <p className="ws-change">{state.wpm} wpm</p>
            )}
            <button type="button" className="btn primary" onClick={onStart}>
              Start
            </button>
          </div>
        )}
        {started && !won && phase === 'stream' && <Window chunks={chunks} index={index} paused={paused} />}
        {started && !won && (phase === 'question' || phase === 'feedback') && p && q && (
          <div className="ws-question" key={`${state.results.length}-${qi}`}>
            <p className="muted small">
              {p.title} · question {qi + 1} of {p.questions.length}
            </p>
            <h3 className="ws-q">{q.q}</h3>
            <ol className="ws-options">
              {q.options.map((opt, i) => {
                const mark = phase === 'feedback' && last ? (i === q.answer ? ' is-right' : i === last.picked ? ' is-wrong' : ' is-dim') : '';
                return (
                  <li key={i}>
                    <button type="button" className={`ws-option${mark}`} aria-disabled={phase !== 'question'} onClick={() => onAnswer(i)}>
                      <span className="ws-key" aria-hidden>
                        {i + 1}
                      </span>
                      {opt}
                    </button>
                  </li>
                );
              })}
            </ol>
            {phase === 'feedback' && last && (
              <div className={`ws-feedback${last.correct ? ' is-ok' : ' is-bad'}`} aria-live="polite">
                <strong>{last.correct ? '✓ Right.' : '✗ Not quite.'}</strong>
                <button ref={nextRef} type="button" className="btn primary" onClick={onNext}>
                  Next →
                </button>
              </div>
            )}
          </div>
        )}
        {won && (
          <div className="ws-done">
            <div className="qm-done">
              {sum.wpm}
              <small>
                words per minute · {sum.right}/{sum.questions} right
              </small>
            </div>
            <p className="ws-best">{sum.topGoodWpm ? `Fastest with good understanding (2 of 3 or better): ${sum.topGoodWpm} wpm` : 'No passage had 2 of 3 right yet. Try a slower start.'}</p>
            <ul className="ws-results">
              {state.results.map((r, i) => (
                <li key={i} style={{ '--i': i } as CSSProperties} className={r.right === r.questions ? 'is-perfect' : undefined}>
                  <span>{state.passages[i].title}</span>
                  <span className="ws-bar" aria-hidden>
                    <span style={{ width: `${Math.min(100, (r.wpm / maxWpm) * 100)}%` }} />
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
      <p className="ws-hint muted small" hidden={won || !started}>
        {phase === 'question' ? 'Pick an answer, or press 1–4.' : phase === 'ready' ? 'Enter: start' : phase === 'stream' ? 'Keep your eyes between the marks.' : 'Enter: go on'}
      </p>
    </div>
  );
}
