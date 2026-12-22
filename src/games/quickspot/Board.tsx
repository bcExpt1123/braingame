import type { CSSProperties, RefObject } from 'react';
import { colorHex, COLORS, questionText, VIEW_W, type QuickSpotState, type Round, type RoundRecord } from './engine';
import { ItemGlyph, ItemIcon } from './ItemShape';

export type Phase = 'idle' | 'hold' | 'ready' | 'scroll' | 'question' | 'feedback' | 'done';

const VIEW_H = 120;

interface Props {
  state: QuickSpotState;
  phase: Phase;
  /** The round on screen: the current one, or the one just answered during feedback. */
  round: Round;
  index: number;
  timeLeft: number;
  last: RoundRecord | null;
  trackRef: RefObject<SVGGElement | null>;
  onAnswer: (v: boolean | number) => void;
}

function AnswerButton({ label, onPick, cls, disabled, hint }: { label: string; onPick: () => void; cls: string; disabled: boolean; hint: string }) {
  return (
    <button
      type="button"
      className={`qs-answer${cls}`}
      disabled={disabled}
      aria-keyshortcuts={hint}
      onPointerDown={(e) => {
        e.preventDefault();
        onPick();
      }}
      onKeyDown={(e) => {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          onPick();
        }
      }}
    >
      {label}
    </button>
  );
}

export function Board({ state, phase, round, index, timeLeft, last, trackRef, onAnswer }: Props) {
  const won = phase === 'done';
  const q = round.question;
  const asking = phase === 'question' || phase === 'feedback';
  const fb = phase === 'feedback' ? last : null;
  const cls = (v: boolean | number) => (fb ? (v === q.answer ? ' is-right' : v === fb.given ? ' is-wrong' : ' is-dim') : '');
  return (
    <div className={`qs-board${won ? ' is-won' : ''}`}>
      <div className="qm-top">
        <span className="qm-chip">Round {Math.min(index + 1, state.rounds.length)}/{state.rounds.length}</span>
        <span className="qm-chip">Right {state.records.filter((r) => r.correct).length}</span>
      </div>
      <div className="qm-timebar" aria-hidden>
        <span style={{ '--p': phase === 'question' ? timeLeft : 0 } as CSSProperties} />
      </div>
      <svg className="qs-window" viewBox={`0 0 ${VIEW_W} ${VIEW_H}`} role="img" aria-label="Strip window">
        <defs>
          <linearGradient id="qs-fade" x1="0" x2="1">
            <stop offset="0" stopColor="var(--bg-elev)" stopOpacity="1" />
            <stop offset="0.06" stopColor="var(--bg-elev)" stopOpacity="0" />
            <stop offset="0.94" stopColor="var(--bg-elev)" stopOpacity="0" />
            <stop offset="1" stopColor="var(--bg-elev)" stopOpacity="1" />
          </linearGradient>
        </defs>
        <rect className="qs-belt" x={0} y={0} width={VIEW_W} height={VIEW_H} rx={14} />
        <line className="qs-rail" x1={0} y1={VIEW_H - 14} x2={VIEW_W} y2={VIEW_H - 14} />
        {phase === 'scroll' && (
          <g ref={trackRef} transform={`translate(${VIEW_W + 30} 0)`}>
            {round.items.map((it, i) => (
              <ItemGlyph key={i} item={it} x={it.x} y={VIEW_H / 2 - 6 + it.y} />
            ))}
          </g>
        )}
        {(phase === 'ready' || phase === 'hold' || phase === 'idle') && (
          <text className="qs-ready" x={VIEW_W / 2} y={VIEW_H / 2 + 8} textAnchor="middle">
            {phase === 'idle' ? 'Objects scroll by here' : 'Watch…'}
          </text>
        )}
        {won && (
          <text className="qs-done" x={VIEW_W / 2} y={VIEW_H / 2 + 10} textAnchor="middle">
            Done!
          </text>
        )}
        <rect x={0} y={0} width={VIEW_W} height={VIEW_H} fill="url(#qs-fade)" pointerEvents="none" />
      </svg>
      {asking ? (
        <div className="qs-question" key={index}>
          <p className="qs-q">
            {q.kind === 'seen' && <ItemIcon item={q.probe} className="qs-probe" />}
            {q.kind === 'count' && q.by === 'color' && <span className="qs-swatch" style={{ background: colorHex(q.value as (typeof COLORS)[number]['id']) }} />}
            <span>{questionText(q)}</span>
          </p>
          <div className={`qs-answers${q.kind === 'count' ? ' is-count' : ''}`}>
            {q.kind === 'seen' ? (
              <>
                <AnswerButton label="Yes" hint="Y" cls={cls(true)} disabled={phase !== 'question'} onPick={() => onAnswer(true)} />
                <AnswerButton label="No" hint="N" cls={cls(false)} disabled={phase !== 'question'} onPick={() => onAnswer(false)} />
              </>
            ) : (
              q.options.map((o, i) => <AnswerButton key={o} label={String(o)} hint={String(i + 1)} cls={cls(o)} disabled={phase !== 'question'} onPick={() => onAnswer(o)} />)
            )}
          </div>
          <p className={`qs-status${fb ? (fb.correct ? ' is-right' : ' is-wrong') : ''}`} aria-live="polite">
            {fb ? (fb.correct ? '✓ Right' : fb.given == null ? `⏱ Time ran out · ${answerText(round)}` : `✗ ${answerText(round)}`) : '\u00a0'}
          </p>
        </div>
      ) : (
        <p className="qs-hint muted small">
          {won
            ? `${state.records.filter((r) => r.correct).length} of ${state.records.length} right`
            : 'Watch the strip closely, then answer a question about it. Questions: did an object go by, or how many of a kind went by.'}
        </p>
      )}
      <div className="qs-strip" aria-hidden>
        {state.rounds.map((_, i) => (
          <span key={i} className={state.records[i] ? (state.records[i].correct ? 'is-right' : 'is-wrong') : undefined} style={{ '--i': i } as CSSProperties} />
        ))}
      </div>
    </div>
  );
}

function answerText(r: Round): string {
  const q = r.question;
  if (q.kind === 'seen') return q.answer ? 'it did go by' : 'it did not go by';
  return `${q.answer} went by`;
}
