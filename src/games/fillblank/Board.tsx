import type { CSSProperties, KeyboardEvent, PointerEvent } from 'react';
import { summarize, type FillBlankState, type QuestionRecord } from './engine';

export type Phase = 'show' | 'feedback' | 'done';

interface Props {
  state: FillBlankState;
  phase: Phase;
  started: boolean;
  paused: boolean;
  won: boolean;
  timeLeft: number;
  last: QuestionRecord | null;
  onPick: (option: number) => void;
}

function pickHandlers(i: number, onPick: (i: number) => void) {
  return {
    onPointerDown: (e: PointerEvent) => {
      if (e.button !== 0) return;
      e.preventDefault();
      onPick(i);
    },
    onKeyDown: (e: KeyboardEvent) => {
      if (e.repeat) return;
      if (e.key === 'Enter' || e.key === ' ') {
        e.preventDefault();
        onPick(i);
      }
    },
  };
}

export function Board({ state, phase, started, paused, won, timeLeft, last, onPick }: Props) {
  const n = state.records.length;
  const total = state.questions.length;
  const shown = phase === 'show' ? n : n - 1;
  const q = state.questions[Math.max(0, Math.min(shown, total - 1))];
  const visible = started && !paused;
  const playing = visible && !won && phase === 'show';
  const fb = phase !== 'show' && last;
  const s = won ? summarize(state) : null;
  return (
    <div className={`fb-board${won ? ' is-won' : ''}`}>
      <div className="qm-top">
        <span className="qm-chip">
          Question {Math.min(phase === 'show' ? n + 1 : n, total)}/{total}
        </span>
        <span className="qm-chip">{state.records.filter((r) => r.correct).length} right</span>
        <span className="qm-chip qm-clock">{phase === 'show' && started && !won ? `${Math.ceil((timeLeft * state.limitMs) / 1000)} s` : '—'}</span>
      </div>
      <div className="qm-timebar" aria-hidden>
        <span style={{ '--p': phase === 'show' ? Math.max(0, timeLeft) : 0 } as CSSProperties} />
      </div>
      <div className={`fb-card${fb ? (last.correct ? ' is-right' : ' is-wrong') : ''}`}>
        {visible ? (
          <p className="fb-sentence" key={shown}>
            {q.before}
            <span className={`fb-blank${fb ? ' is-filled' : ''}`}>{fb ? last.word : ' '}</span>
            {q.after}
          </p>
        ) : (
          <p className="fb-sentence muted">{paused ? 'Paused' : 'Pick the word that fits the sentence best.'}</p>
        )}
        {visible && <span className={`fb-level is-${q.level}`}>{q.level}</span>}
      </div>
      <div className="fb-options" role="group" aria-label="Choices">
        {q.options.map((w, i) => {
          const cls = fb ? (i === q.answer ? ' is-answer' : w === last.given ? ' is-miss' : ' is-other') : '';
          return (
            <button key={i} type="button" className={`fb-option${cls}`} disabled={!playing} aria-label={visible ? `${w} (key ${i + 1})` : `Choice ${i + 1}`} {...pickHandlers(i, onPick)}>
              <span className="fb-key" aria-hidden>
                {i + 1}
              </span>
              <span key={shown} className="fb-word">
                {visible ? w : '…'}
              </span>
            </button>
          );
        })}
      </div>
      <p className={`fb-last small${last ? (last.correct ? ' is-correct' : ' is-wrong') : ''}`} aria-live="polite">
        {s
          ? `${s.correct} right · ${s.accuracy}%${s.correct ? ` · median ${(s.medianRtMs / 1000).toFixed(1)} s` : ''}`
          : last
            ? last.given == null
              ? `⏱ Time · it was “${last.word}”`
              : last.correct
                ? `✓ ${last.word}${last.speedBonus ? ` · +${last.speedBonus} speed` : ''}`
                : `✗ “${last.given}” doesn't fit · it was “${last.word}”`
            : ' '}
      </p>
      <div className="fb-strip" aria-hidden>
        {state.records.map((r, i) => (
          <span key={i} className={r.correct ? 'is-correct' : r.given == null ? 'is-timeout' : 'is-wrong'} style={{ '--i': i } as CSSProperties} />
        ))}
      </div>
    </div>
  );
}
