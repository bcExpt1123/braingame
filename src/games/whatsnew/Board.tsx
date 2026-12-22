import { type CSSProperties, type KeyboardEvent, type PointerEvent } from 'react';
import { COLS, itemName, SLOTS, summarize, type Item, type RoundRecord, type WhatsNewState } from './engine';
import { ShapeIcon } from './Shape';

/** hold: not started or paused · study · blank · pick · feedback · done */
export type Phase = 'hold' | 'study' | 'blank' | 'pick' | 'feedback' | 'done';

interface Props {
  state: WhatsNewState;
  phase: Phase;
  started: boolean;
  won: boolean;
  /** 1 → 0 while picking. */
  timeLeft: number;
  last: RoundRecord | null;
  onPick: (slot: number) => void;
}

function pickHandlers(slot: number, onPick: (s: number) => void) {
  return {
    onPointerDown: (e: PointerEvent) => {
      if (e.button !== 0) return;
      e.preventDefault();
      onPick(slot);
    },
    onKeyDown: (e: KeyboardEvent) => {
      if (e.repeat) return;
      if (e.key === 'Enter' || e.key === ' ') {
        e.preventDefault();
        onPick(slot);
      }
    },
  };
}

const PROMPT: Partial<Record<Phase, string>> = { hold: 'Study the scene. One new object will appear.', study: 'Study the scene…', blank: '…', pick: 'Which one is new?' };

export function Board({ state, phase, started, won, timeLeft, last, onPick }: Props) {
  const n = state.records.length;
  const total = state.added.length;
  const fb = (phase === 'feedback' || phase === 'done') && last;
  // During feedback the round just played is shown: the scene before it plus its new object.
  const before = fb ? [...state.initial, ...state.added.slice(0, n - 1)] : [...state.initial, ...state.added.slice(0, n)];
  const added = fb ? last.added : state.added[n];
  const showAdded = phase === 'pick' || !!fb;
  const visible = started && (phase === 'study' || phase === 'pick' || !!fb);
  const items: Item[] = visible ? (showAdded && added ? [...before, added] : before) : [];
  const bySlot = new Map(items.map((it) => [it.slot, it]));
  const s = won ? summarize(state) : null;
  return (
    <div className={`wn-board${won ? ' is-won' : ''}`}>
      <div className="qm-top">
        <span className="qm-chip">
          Round {Math.min(fb ? n : n + 1, total)}/{total}
        </span>
        <span className="qm-chip">{before.length + (showAdded ? 1 : 0)} objects</span>
        <span className="qm-chip qm-clock">{state.records.reduce((a, r) => a + r.points, 0)} pts</span>
      </div>
      <div className="qm-timebar" aria-hidden>
        <span style={{ '--p': phase === 'pick' ? Math.max(0, timeLeft) : 0 } as CSSProperties} />
      </div>
      <p className="wn-prompt small" aria-live="polite">
        {s
          ? `${s.correct} of ${s.rounds} right · biggest scene ${s.bestSize}`
          : fb
            ? last.correct
              ? `✓ The ${itemName(last.added)} · +${last.points}`
              : `${last.given == null ? '⏱ Time' : '✗ Not that one'} · the new one was the ${itemName(last.added)}`
            : started
              ? PROMPT[phase] ?? ''
              : PROMPT.hold}
      </p>
      <div className={`wn-scene is-${phase}${fb ? (last.correct ? ' is-right' : ' is-wrong') : ''}`} style={{ '--cols': COLS } as CSSProperties} role="group" aria-label="Scene">
        {Array.from({ length: SLOTS }, (_, slot) => {
          const it = bySlot.get(slot);
          const d = { '--d': Math.floor(slot / COLS) + (slot % COLS) } as CSSProperties;
          if (!it) return <span key={slot} className="wn-spot" style={d} />;
          const isNew = fb && added && slot === added.slot;
          const mark = isNew ? (last.correct ? ' is-found' : ' is-missed') : fb && last.given === slot ? ' is-wrong' : '';
          return (
            <button
              key={slot}
              type="button"
              className={`wn-spot wn-item${mark}`}
              style={d}
              disabled={phase !== 'pick'}
              aria-label={itemName(it)}
              {...pickHandlers(slot, onPick)}
            >
              <ShapeIcon shape={it.shape} color={it.color} />
            </button>
          );
        })}
      </div>
      <div className="wn-strip" aria-hidden>
        {state.records.map((r, i) => (
          <span key={i} className={r.correct ? 'is-correct' : r.given == null ? 'is-timeout' : 'is-wrong'} style={{ '--i': i } as CSSProperties} />
        ))}
      </div>
    </div>
  );
}
