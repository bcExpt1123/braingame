import type { CSSProperties } from 'react';
import { formatClock } from './clock';
import { ACTION_KEYS, itemById, reminderText, type ActionKey, type Card, type Kind, type RtState, type Summary } from './engine';

export type Fx = { n: number; kind: 'ok' | 'bad' } | null;

interface Props {
  state: RtState;
  phase: 'idle' | 'study' | 'running' | 'paused' | 'done';
  card: Card | null;
  /** Game time to show while the clock is open, else null. */
  clockMs: number | null;
  summary: Summary | null;
  sortFx: Fx;
  actionFx: Partial<Record<ActionKey, Fx>>;
  onSort: (k: Kind) => void;
  onAction: (k: ActionKey) => void;
  onClock: () => void;
  onBegin: () => void;
}

const fxClass = (fx: Fx | undefined) => (fx ? ` fx-${fx.kind}-${fx.n % 2}` : '');
const press = (fn: () => void) => ({
  onPointerDown: (e: React.PointerEvent) => {
    if (e.button !== 0) return;
    e.preventDefault();
    fn();
  },
  onKeyDown: (e: React.KeyboardEvent) => e.key === 'Enter' && fn(),
});

export function Board({ state, phase, card, clockMs, summary, sortFx, actionFx, onSort, onAction, onClock, onBegin }: Props) {
  if (phase === 'idle')
    return (
      <div className="rt-board">
        <div className="rt-intro">
          <h3>How it goes</h3>
          <p>
            After Start you get your reminders, such as “when you see the boat, press W” or “at 1:30 on the clock, press E”. Take as long as you like to learn them, then begin.
          </p>
          <p>
            Cards then come one at a time: sort each as an <b>Animal</b> (<kbd>F</kbd> or <kbd>←</kbd>) or a <b>Thing</b> (<kbd>J</kbd> or <kbd>→</kbd>). Act on your reminders when their moment comes. Nothing will remind you; open the clock (<kbd>C</kbd>) whenever you need it.
          </p>
        </div>
      </div>
    );
  if (phase === 'study')
    return (
      <div className="rt-board">
        <div className="rt-intro">
          <h3>Your reminders</h3>
          <ol>
            {state.reminders.map((r) => (
              <li key={r.id}>{reminderText(r)}</li>
            ))}
          </ol>
          <p>
            Meanwhile, sort every card: <b>Animal</b> (<kbd>F</kbd> or <kbd>←</kbd>) or <b>Thing</b> (<kbd>J</kbd> or <kbd>→</kbd>). The clock (<kbd>C</kbd>) can be opened whenever you like.
          </p>
          <p className="muted small">Nothing will remind you once the cards start. The clock starts at 0:00 when you begin.</p>
          <button type="button" className="btn primary rt-begin" onClick={onBegin} autoFocus>
            I’ve got them — begin
          </button>
        </div>
      </div>
    );

  const running = phase === 'running';
  if (phase === 'done' && summary)
    return (
      <div className="rt-board is-won">
        <div className="rt-done">
          <strong>Round over</strong>
          <span>
            {summary.onTime} of {summary.occasions} reminders on time · {summary.falseAlarms} false alarm{summary.falseAlarms === 1 ? '' : 's'} · {summary.cardsRight} cards right · clock opened {summary.clockOpens}×
          </span>
        </div>
        <ul className="rt-review">
          {state.reminders.map((r, ri) => (
            <li key={r.id} style={{ '--i': ri } as CSSProperties}>
              <span className="rt-review-text">{reminderText(r)}</span>
              <span className="rt-review-marks">
                {state.occasions
                  .filter((o) => o.reminder === r.id)
                  .map((o) =>
                    o.status === 'done' ? (
                      <span key={o.id} className="rt-mark is-done" title={`Due ${formatClock(o.cueMs)}, pressed at ${formatClock(o.pressMs!)}`}>
                        ✓ {formatClock(o.pressMs!)}
                      </span>
                    ) : (
                      <span key={o.id} className="rt-mark is-missed" title={`Due ${formatClock(o.cueMs)}`}>
                        ✗ {formatClock(o.cueMs)}
                      </span>
                    ),
                  )}
              </span>
            </li>
          ))}
        </ul>
      </div>
    );

  const item = card ? itemById(card.item) : null;
  return (
    <div className="rt-board">
      <div className="rt-top">
        <button type="button" className={`btn rt-clock${clockMs !== null ? ' is-open' : ''}`} disabled={!running} {...press(onClock)} aria-label="Open the clock (C)">
          🕒 {clockMs !== null ? <b>{formatClock(clockMs)}</b> : <span>Clock</span>} <kbd>C</kbd>
        </button>
      </div>
      <div className={`rt-stage${fxClass(sortFx)}`}>
        {item && card && (
          <div key={card.index} className={`rt-card${card.status !== 'pending' ? ' is-sorted' : ''}`} aria-label={item.name}>
            <span className="rt-emoji">{item.emoji}</span>
          </div>
        )}
      </div>
      <div className="rt-sort">
        <button type="button" className="btn rt-sort-btn" disabled={!running} {...press(() => onSort('animal'))}>
          <kbd>F</kbd> Animal
        </button>
        <button type="button" className="btn rt-sort-btn" disabled={!running} {...press(() => onSort('thing'))}>
          Thing <kbd>J</kbd>
        </button>
      </div>
      <div className="rt-actions" role="group" aria-label="Reminder keys">
        {ACTION_KEYS.map((k) => (
          <button key={k} type="button" className={`btn rt-action${fxClass(actionFx[k])}`} disabled={!running} {...press(() => onAction(k))}>
            {k}
          </button>
        ))}
      </div>
    </div>
  );
}
