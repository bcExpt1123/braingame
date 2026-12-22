import { useEffect, useRef, useState, type CSSProperties, type FormEvent } from 'react';
import { storyText, summarize, type StoryRound, type Sum } from './engine';
import type { AnswerMode } from './settings';
import type { FactKind } from './stories';
import type { Given } from './StoryRecallGame';

export type Phase = 'ready' | 'read' | 'delay' | 'question' | 'feedback' | 'done';

interface Props {
  phase: Phase;
  round: StoryRound;
  si: number;
  stories: number;
  qi: number;
  answer: AnswerMode;
  given: Given | null;
  answers: { kind: FactKind; correct: boolean }[];
  readMs: number[];
  sum: Sum;
  sums: { done: number; right: number; lastOk: boolean | null };
  left: number;
  /** Seconds the delay lasts in all. */
  total: number;
  started: boolean;
  paused: boolean;
  rounds: StoryRound[];
  onStart: () => void;
  onDone: () => void;
  onSum: (v: number) => void;
  onAnswer: (v: string) => void;
  onNext: () => void;
}

/** Seconds, with a decimal under 10 s. */
export const secs = (ms: number) => `${(ms / 1000).toFixed(ms < 10000 ? 1 : 0)} s`;

const KIND_LABEL: Record<FactKind, string> = { who: 'Who', where: 'Where', when: 'When', 'how many': 'How many', what: 'What', order: 'Order' };

function TypeAnswer({ onAnswer }: { onAnswer: (v: string) => void }) {
  const [text, setText] = useState('');
  const ref = useRef<HTMLInputElement>(null);
  useEffect(() => ref.current?.focus({ preventScroll: true }), []);
  const submit = (e: FormEvent) => {
    e.preventDefault();
    if (text.trim()) onAnswer(text);
  };
  return (
    <form className="sr-type" onSubmit={submit}>
      <input ref={ref} value={text} onChange={(e) => setText(e.target.value)} autoComplete="off" spellCheck={false} aria-label="Your answer" placeholder="Type your answer…" />
      <button type="submit" className="btn primary" disabled={!text.trim()}>
        Answer
      </button>
    </form>
  );
}

export function Board(props: Props) {
  const { phase, round, si, stories, qi, answer, given, answers, readMs, sum, sums, left, total, started, paused, rounds, onStart, onDone, onSum, onAnswer, onNext } = props;
  const won = phase === 'done';
  const q = round?.questions[qi];
  const s = summarize(answers);

  return (
    <div className={`sr-board${won ? ' is-won' : ''}`}>
      <div className="sr-top">
        <span className="qm-chip">
          Story {Math.min(si + 1, stories)}/{stories}
        </span>
        {(phase === 'question' || phase === 'feedback') && (
          <span className="qm-chip">
            Question {qi + 1}/{round.questions.length}
          </span>
        )}
        <span className="qm-chip">✓ {s.right}</span>
      </div>
      <div className={`sr-card${paused ? ' is-paused' : ''}`}>
        {!started && <p className="sr-intro">Read a short story at your own pace. After a short delay, answer questions about its details: who, where, when, how many and in what order.</p>}
        {started && phase === 'ready' && (
          <div className="sr-ready">
            <p className="muted small">
              Story {si + 1} of {stories}
            </p>
            <h3>{round.story.title}</h3>
            <p className="muted small">Read it once, as carefully as you like. You can’t look back.</p>
            <button type="button" className="btn primary" onClick={onStart}>
              Show the story
            </button>
          </div>
        )}
        {phase === 'read' && (
          <div className="sr-read">
            <h3>{round.story.title}</h3>
            <p className="sr-text">{storyText(round.story)}</p>
            <button type="button" className="btn primary" onClick={onDone}>
              Done reading
            </button>
          </div>
        )}
        {phase === 'delay' && (
          <div className="sr-delay">
            <div className="sr-clock" style={{ '--deg': `${(left / Math.max(1, total)) * 360}deg` } as CSSProperties} aria-label={`${left} seconds left`}>
              {left}
            </div>
            <p className="muted small">A few easy sums before the questions.</p>
            <p className={`sr-sum${sums.lastOk === false ? ' is-bad' : ''}`} key={sums.done}>
              {sum.a} + {sum.b} = ?
            </p>
            <div className="sr-sum-options">
              {sum.options.map((v, i) => (
                <button key={`${sums.done}-${v}`} type="button" className="sr-option" onPointerDown={() => onSum(v)}>
                  <span className="sr-key">{i + 1}</span>
                  {v}
                </button>
              ))}
            </div>
            <p className="muted small">
              {sums.done} done · {sums.right} right
            </p>
          </div>
        )}
        {(phase === 'question' || phase === 'feedback') && q && (
          <div className="sr-question" key={`${si}-${qi}`}>
            <span className={`sr-kind is-${q.kind.replace(' ', '-')}`}>{KIND_LABEL[q.kind]}</span>
            <h3 className="sr-q">{q.q}</h3>
            {phase === 'question' && (answer === 'pick' || q.pickOnly) && (
              <div className="sr-options">
                {q.options.map((o, i) => (
                  <button key={o} type="button" className="sr-option" onPointerDown={() => onAnswer(o)}>
                    <span className="sr-key">{i + 1}</span>
                    {o}
                  </button>
                ))}
              </div>
            )}
            {phase === 'question' && answer === 'type' && !q.pickOnly && <TypeAnswer onAnswer={onAnswer} />}
            {phase === 'feedback' && given && (
              <div className={`sr-feedback${given.correct ? ' is-ok' : ' is-bad'}`} aria-live="polite">
                <strong>{given.correct ? `✓ ${q.answer}` : `✗ It was: ${q.answer}`}</strong>
                {!given.correct && given.value && <span className="muted small">You said: {given.value}</span>}
                <button type="button" className="btn" onClick={onNext}>
                  Next →
                </button>
              </div>
            )}
          </div>
        )}
        {won && (
          <div className="sr-done">
            <div className="qm-done">
              {s.right}/{s.questions}
              <small>details remembered</small>
            </div>
            <ul className="sr-kinds">
              {Object.entries(s.byKind).map(([k, v], i) => (
                <li key={k} style={{ '--i': i } as CSSProperties}>
                  <span>{KIND_LABEL[k as FactKind]}</span>
                  <span className="sr-bar">
                    <span style={{ width: `${(v.right / v.of) * 100}%` }} />
                  </span>
                  <span className="qm-chip">
                    {v.right}/{v.of}
                  </span>
                </li>
              ))}
            </ul>
            <p className="muted small">
              Reading time: {rounds.map((rd, i) => `${rd.story.title} ${secs(readMs[i] ?? 0)}`).join(' · ')} (not scored)
            </p>
          </div>
        )}
      </div>
      <p className="sr-hint muted small" hidden={!started || won}>
        {phase === 'ready'
          ? 'Enter: show the story'
          : phase === 'read'
            ? 'Enter: done reading'
            : phase === 'delay'
              ? 'Keys 1–3 answer the sums.'
              : phase === 'question'
                ? answer === 'pick' || q?.pickOnly
                  ? 'Pick an answer, or press 1–4.'
                  : 'Type and press Enter.'
                : 'Enter: next'}
      </p>
    </div>
  );
}
