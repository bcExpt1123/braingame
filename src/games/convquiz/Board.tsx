import { useEffect, useRef, type CSSProperties } from 'react';
import { currentPosition, summarize, type Answer, type ConvQuizState, type DealtConversation } from './engine';
import type { ShowMode } from './settings';

export type Phase = 'listen' | 'question' | 'feedback' | 'done';

interface Props {
  state: ConvQuizState;
  conv: number;
  phase: Phase;
  mode: ShowMode;
  /** The audio mode was asked for but this browser can't speak. */
  noSpeech: boolean;
  spoken: number;
  heard: number;
  audioDone: boolean;
  last: Answer | null;
  started: boolean;
  won: boolean;
  onToQuestions: () => void;
  onReplay: () => void;
  onAnswer: (option: number) => void;
  onNext: () => void;
}

const LEVEL_TEXT = { easy: 'Easy', medium: 'Medium', hard: 'Hard' } as const;

function Avatar({ who, name, speaking }: { who: 0 | 1; name: string; speaking?: boolean }) {
  return (
    <span className={`cq-avatar is-p${who}${speaking ? ' is-speaking' : ''}`} aria-hidden>
      {name[0]}
    </span>
  );
}

function Transcript({ c, upTo, current }: { c: DealtConversation; upTo: number; current: number }) {
  const endRef = useRef<HTMLLIElement>(null);
  useEffect(() => {
    endRef.current?.scrollIntoView({ block: 'nearest' });
  }, [upTo]);
  return (
    <ol className="cq-lines">
      {c.lines.slice(0, upTo).map((line, i) => (
        <li
          key={i}
          ref={i === upTo - 1 ? endRef : undefined}
          className={`cq-line is-p${line.who}${i === current ? ' is-current' : ''}`}
          style={{ '--i': i } as CSSProperties}
        >
          <Avatar who={line.who} name={c.people[line.who]} />
          <div className="cq-bubble">
            <span className="cq-name">{c.people[line.who]}</span>
            {line.text}
          </div>
        </li>
      ))}
    </ol>
  );
}

function Listen({ c, mode, spoken, heard, audioDone, noSpeech, onToQuestions, onReplay }: { c: DealtConversation } & Pick<Props, 'mode' | 'spoken' | 'heard' | 'audioDone' | 'noSpeech' | 'onToQuestions' | 'onReplay'>) {
  const speaker = spoken >= 0 && spoken < c.lines.length ? c.lines[spoken].who : null;
  return (
    <div className="cq-listen">
      <h3 className="cq-title">{c.title}</h3>
      {noSpeech && <p className="cq-note small">This browser can’t read aloud, so the conversation is shown as text.</p>}
      {mode === 'text' && <Transcript c={c} upTo={c.lines.length} current={-1} />}
      {mode === 'both' && <Transcript c={c} upTo={Math.min(c.lines.length, heard + 1)} current={spoken} />}
      {mode === 'audio' && (
        <div className="cq-stage" aria-live="polite">
          {([0, 1] as const).map((who) => (
            <div key={who} className="cq-person">
              <Avatar who={who} name={c.people[who]} speaking={speaker === who} />
              <span>{c.people[who]}</span>
            </div>
          ))}
          <p className="muted small cq-progress">
            {audioDone ? 'Finished.' : spoken < 0 ? 'Listen…' : `Line ${spoken + 1} of ${c.lines.length}`}
          </p>
        </div>
      )}
      <div className="cq-actions">
        {mode !== 'text' && (
          <button type="button" className="btn" onClick={onReplay}>
            ↻ Play again
          </button>
        )}
        <button type="button" className={`btn${mode === 'text' || audioDone ? ' primary' : ''}`} onClick={onToQuestions}>
          Questions →
        </button>
      </div>
    </div>
  );
}

export function Board(props: Props) {
  const { state, conv, phase, mode, last, started, won, onAnswer, onNext } = props;
  const c = state.conversations[conv];
  const pos = phase === 'feedback' && last ? { conversation: last.conversation, question: last.question } : currentPosition(state);
  const q = pos ? state.conversations[pos.conversation]?.questions[pos.question] : undefined;
  const nextRef = useRef<HTMLButtonElement>(null);
  useEffect(() => {
    if (phase === 'feedback') nextRef.current?.focus({ preventScroll: true });
  }, [phase]);

  if (!c) return <div className="cq-board">No conversations for these settings.</div>;
  const sum = summarize(state);

  return (
    <div className={`cq-board${won ? ' is-won' : ''}`}>
      <div className="cq-top">
        <span className="qm-chip">Conversation {conv + 1}/{state.conversations.length}</span>
        <span className={`qm-chip cq-level is-${c.level}`}>{LEVEL_TEXT[c.level]}</span>
        <span className="qm-chip">✓ {sum.correct}</span>
      </div>
      <div className="cq-card">
        {!started && (
          <div className="cq-intro">
            <p>Read or listen to a short conversation, then answer three questions about what was said and what was meant.</p>
            <p className="muted small">The conversation is hidden while you answer.</p>
          </div>
        )}
        {started && !won && phase === 'listen' && <Listen c={c} {...props} />}
        {started && !won && (phase === 'question' || phase === 'feedback') && q && pos && (
          <div className="cq-question" key={`${pos.conversation}-${pos.question}`}>
            <p className="muted small">
              {c.title} · question {pos.question + 1} of {c.questions.length}
            </p>
            <h3 className="cq-q">{q.q}</h3>
            <ol className="cq-options">
              {q.options.map((opt, i) => {
                const mark = phase === 'feedback' && last ? (i === q.answer ? ' is-right' : i === last.picked ? ' is-wrong' : ' is-dim') : '';
                return (
                  <li key={i}>
                    <button type="button" className={`cq-option${mark}`} aria-disabled={phase !== 'question'} onClick={() => onAnswer(i)}>
                      <span className="cq-key" aria-hidden>{i + 1}</span>
                      {opt}
                    </button>
                  </li>
                );
              })}
            </ol>
            {phase === 'feedback' && last && (
              <div className={`cq-feedback${last.correct ? ' is-ok' : ' is-bad'}`} aria-live="polite">
                <strong>{last.correct ? '✓ Right.' : '✗ Not quite.'}</strong> {q.why}
                <button ref={nextRef} type="button" className="btn primary" onClick={onNext}>
                  {state.over ? 'Finish' : 'Next →'}
                </button>
              </div>
            )}
          </div>
        )}
        {won && (
          <div className="cq-done">
            <div className="qm-done">
              {sum.correct}/{sum.questions}
              <small>answers right</small>
            </div>
            <ul className="cq-results">
              {state.conversations.map((cv, ci) => {
                const got = state.answers.filter((a) => a.conversation === ci && a.correct).length;
                return (
                  <li key={cv.id} style={{ '--i': ci } as CSSProperties} className={got === cv.questions.length ? 'is-perfect' : undefined}>
                    <span>{cv.title}</span>
                    <span className="qm-chip">
                      {got}/{cv.questions.length}
                    </span>
                  </li>
                );
              })}
            </ul>
            <p className="muted small">
              {sum.perfect} perfect conversation{sum.perfect === 1 ? '' : 's'}
              {sum.correct ? ` · median ${(sum.medianRtMs / 1000).toFixed(1)} s per right answer` : ''}
              {mode === 'audio' ? ' · audio only' : ''}
            </p>
          </div>
        )}
      </div>
      <p className="cq-hint muted small" hidden={won || !started}>
        {phase === 'question' ? 'Pick an answer, or press 1–4.' : phase === 'listen' ? `Enter: questions${mode !== 'text' ? ' · R: play again' : ''}` : 'Enter: go on'}
      </p>
    </div>
  );
}
