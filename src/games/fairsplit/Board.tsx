import type { CSSProperties, KeyboardEvent, PointerEvent } from 'react';
import { BOARD_R, DOT_R, lineEnds, summarize, type BoardRecord, type Choice, type FairSplitState } from './engine';

export type Phase = 'show' | 'feedback' | 'done';

interface Props {
  state: FairSplitState;
  phase: Phase;
  started: boolean;
  paused: boolean;
  won: boolean;
  /** 1 → 0 while the board is up. */
  timeLeft: number;
  /** The answer just given, shown while the next board waits. */
  last: BoardRecord | null;
  onAnswer: (c: Choice) => void;
}

const CHOICES: { id: Choice; label: string; key: string }[] = [
  { id: 'left', label: '◀ Left', key: 'left arrow' },
  { id: 'even', label: '= Even', key: 'down arrow or =' },
  { id: 'right', label: 'Right ▶', key: 'right arrow' },
];

/** Pointer-down answers (a speed game can't wait for click); Enter/Space for a focused button. */
function answerHandlers(choice: Choice, onAnswer: (c: Choice) => void) {
  return {
    onPointerDown: (e: PointerEvent) => {
      if (e.button !== 0) return;
      e.preventDefault();
      onAnswer(choice);
    },
    onKeyDown: (e: KeyboardEvent) => {
      if (e.repeat) return;
      if (e.key === 'Enter' || e.key === ' ') {
        e.preventDefault();
        onAnswer(choice);
      }
    },
  };
}

function lastText(r: BoardRecord): string {
  const counts = `${r.left} | ${r.right}`;
  if (r.given == null) return `⏱ Time · ${counts}`;
  return `${r.correct ? '✓' : '✗'} ${counts}${r.correct && r.speedBonus ? ` · +${r.speedBonus} speed` : ''}`;
}

export function Board({ state, phase, started, paused, won, timeLeft, last, onAnswer }: Props) {
  const n = state.records.length;
  const total = state.boards.length;
  // During feedback the board just answered stays up, with its counts on each side.
  const shownIndex = phase === 'feedback' ? n - 1 : n;
  const board = state.boards[Math.min(shownIndex, total - 1)];
  const showDots = started && !paused && !won && board;
  const playing = started && !paused && !won && phase === 'show';
  const [x1, y1, x2, y2] = board ? lineEnds(board.line) : [50, 4, 50, 96];
  const s = won ? summarize(state) : null;
  return (
    <div className={`fs-board${won ? ' is-won' : ''}`}>
      <div className="qm-top">
        <span className="qm-chip">
          Board {Math.min(phase === 'show' ? n + 1 : n, total)}/{total}
        </span>
        <span className="qm-chip">{state.records.filter((r) => r.correct).length} right</span>
        <span className="qm-chip qm-clock">{phase === 'show' && started && !won ? `${Math.ceil((timeLeft * state.itemMs) / 1000)} s` : '—'}</span>
      </div>
      <div className="qm-timebar" aria-hidden>
        <span style={{ '--p': phase === 'show' ? Math.max(0, timeLeft) : 0 } as CSSProperties} />
      </div>
      <div className={`fs-stage${phase === 'feedback' && last ? (last.correct ? ' is-right' : ' is-wrong') : ''}`}>
        <svg viewBox="0 0 100 100" className="fs-svg" role="img" aria-label={showDots ? 'Dots on both sides of a line' : 'Board'}>
          <circle cx={50} cy={50} r={BOARD_R} className="fs-disc" />
          {showDots && (
            <g key={shownIndex} className="fs-dots">
              {board.dots.map((d, i) => (
                <circle key={i} cx={d.x} cy={d.y} r={DOT_R} className={`fs-dot${phase === 'feedback' ? ` is-${d.side}` : ''}`} />
              ))}
            </g>
          )}
          <line x1={x1} y1={y1} x2={x2} y2={y2} className="fs-line" />
          {phase === 'feedback' && last && showDots && (
            <g className="fs-counts" aria-hidden>
              <text x={14} y={12}>
                {last.left}
              </text>
              <text x={86} y={12}>
                {last.right}
              </text>
            </g>
          )}
        </svg>
        {!started && <span className="fs-overlay muted">Which side has more dots?</span>}
        {paused && <span className="fs-overlay muted">Paused</span>}
        {s && (
          <span className="fs-overlay fs-done">
            <strong>{s.correct} right</strong>
            <span className="small">
              {s.accuracy}% · even boards {s.evenRight}/{s.evenTotal}
              {s.correct ? ` · median ${(s.medianRtMs / 1000).toFixed(2)} s` : ''}
            </span>
          </span>
        )}
      </div>
      {/* The buttons stay mounted so keyboard focus survives each answer. */}
      <div className="fs-choices" role="group" aria-label="Which side has more dots?">
        {CHOICES.map((c) => (
          <button
            key={c.id}
            type="button"
            className={`fs-choice${phase === 'feedback' && last?.answer === c.id ? ' is-answer' : ''}${phase === 'feedback' && last?.given === c.id && !last.correct ? ' is-miss' : ''}`}
            disabled={!playing}
            aria-label={`${c.label.replace(/[◀▶=]/g, '').trim()} (${c.key})`}
            {...answerHandlers(c.id, onAnswer)}
          >
            {c.label}
          </button>
        ))}
      </div>
      <p className={`fs-last small${last ? (last.correct ? ' is-correct' : ' is-wrong') : ''}`} key={n} aria-live="polite">
        {last && !won ? lastText(last) : ' '}
      </p>
      <div className="fs-strip" aria-hidden>
        {state.records.map((r, i) => (
          <span key={i} className={r.correct ? 'is-correct' : r.given == null ? 'is-timeout' : 'is-wrong'} style={{ '--i': i } as CSSProperties} />
        ))}
      </div>
    </div>
  );
}
