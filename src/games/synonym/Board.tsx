import type { CSSProperties, KeyboardEvent, PointerEvent } from 'react';
import { summarize, TRAP_LABEL, type QuestionRecord, type SynonymState } from './engine';

export type Phase = 'show' | 'feedback' | 'done';

interface Props {
  state: SynonymState;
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
    <div className={`sp-board${won ? ' is-won' : ''}`}>
      <div className="qm-top">
        <span className="qm-chip">
          Word {Math.min(phase === 'show' ? n + 1 : n, total)}/{total}
        </span>
        <span className="qm-chip">{state.records.filter((r) => r.correct).length} right</span>
        <span className="qm-chip qm-clock">{phase === 'show' && started && !won ? `${Math.ceil((timeLeft * state.limitMs) / 1000)} s` : '—'}</span>
      </div>
      <div className="qm-timebar" aria-hidden>
        <span style={{ '--p': phase === 'show' ? Math.max(0, timeLeft) : 0 } as CSSProperties} />
      </div>
      <div className={`sp-card${fb ? (last.correct ? ' is-right' : ' is-wrong') : ''}`}>
        <span className="sp-prompt muted small">Which word means the same as</span>
        {visible ? (
          <p className="sp-target" key={shown}>
            {q.word}
          </p>
        ) : (
          <p className="sp-target muted">{paused ? 'Paused' : '…'}</p>
        )}
      </div>
      <div className="sp-options" role="group" aria-label="Choices">
        {q.options.map((w, i) => {
          const cls = fb ? (i === q.answer ? ' is-answer' : w === last.given ? ' is-miss' : ' is-other') : '';
          return (
            <button key={i} type="button" className={`sp-option${cls}`} disabled={!playing} aria-label={visible ? `${w} (key ${i + 1})` : `Choice ${i + 1}`} {...pickHandlers(i, onPick)}>
              <span className="sp-key" aria-hidden>
                {i + 1}
              </span>
              <span key={shown} className="sp-word">
                {visible ? w : '…'}
              </span>
            </button>
          );
        })}
      </div>
      <p className={`sp-last small${last ? (last.correct ? ' is-correct' : ' is-wrong') : ''}`} aria-live="polite">
        {s
          ? `${s.correct} right · ${s.accuracy}%${s.wrong ? ` · fell for ${s.traps.antonym} opposite, ${s.traps.lookalike} look-alike, ${s.traps.related} related` : ''}`
          : last
            ? last.given == null
              ? `⏱ Time · ${last.word} = ${last.synonym}`
              : last.correct
                ? `✓ ${last.word} = ${last.synonym}${last.speedBonus ? ` · +${last.speedBonus} speed` : ''}`
                : `✗ “${last.given}” is ${last.trap ? TRAP_LABEL[last.trap] : 'not it'} · ${last.word} = ${last.synonym}`
            : ' '}
      </p>
      <div className="sp-strip" aria-hidden>
        {state.records.map((r, i) => (
          <span key={i} className={r.correct ? 'is-correct' : r.given == null ? 'is-timeout' : 'is-wrong'} style={{ '--i': i } as CSSProperties} />
        ))}
      </div>
    </div>
  );
}
