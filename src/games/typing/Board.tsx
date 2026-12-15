import type { CSSProperties, ReactNode, RefObject } from 'react';
import { liveHint, type Item, type TypingState } from './engine';
import { inputHint, LANG_NAME, modeName } from './settings';
import { SPEED_LABEL, SPEED_TITLE, SPEED_UNITS, type SpeedUnit } from './speed';

/** How many upcoming items to show, by mode. */
const NEXT_COUNT = { keys: 5, sequences: 2, words: 3, text: 1 } as const;

export interface InputHandlers {
  onInput: (e: React.FormEvent<HTMLInputElement>) => void;
  onCompositionStart: () => void;
  onCompositionEnd: (e: React.CompositionEvent<HTMLInputElement>) => void;
}

interface Props {
  state: TypingState;
  started: boolean;
  running: boolean;
  won: boolean;
  timeLeft: number;
  secondsLeft: number;
  /** Speed in the chosen unit, already formatted ("42", "3.5"). */
  speed: string;
  unit: SpeedUnit;
  onUnit: (unit: SpeedUnit) => void;
  accuracy: number;
  /** Bumped on every wrong key, to replay the miss flash. */
  missKey: number;
  focused: boolean;
  inputRef: RefObject<HTMLInputElement | null>;
  handlers: InputHandlers;
  onFocusChange: (focused: boolean) => void;
}

const showPinyin = (s: string, lang: string) => (lang === 'chinese' ? s.replace(/v/g, 'ü') : s);

function CurrentItem({ item, state, missKey }: { item: Item; state: TypingState; missKey: number }) {
  const { seg: at, buf } = state.cursor;
  const cls = (i: number) => (i < at ? 'is-done' : i === at ? 'is-cur' : 'is-todo');
  if (!item.hinted) {
    return (
      <p className="ty-text" aria-label={item.text}>
        {item.segments.map((s, i) => (
          <span key={i === at ? `c${i}-${missKey}` : i} className={`ty-ch ${cls(i)}${i === at && missKey ? ' is-miss' : ''}${s.text === ' ' ? ' is-space' : ''}`}>
            {s.text}
          </span>
        ))}
      </p>
    );
  }
  return (
    <div className="ty-cjk" aria-label={item.text}>
      {item.segments.map((s, i) => {
        const h = i === at ? liveHint(s, buf) : { typed: '', rest: s.hint };
        return (
          <span key={i === at ? `c${i}-${missKey}` : i} className={`ty-seg ${cls(i)}${i === at && missKey ? ' is-miss' : ''}`}>
            <span className="ty-glyph">{s.text}</span>
            <span className="ty-hint">
              {h.typed ? <b>{showPinyin(h.typed, state.lang)}</b> : null}
              {showPinyin(h.rest, state.lang)}
            </span>
          </span>
        );
      })}
    </div>
  );
}

/** The speed value with its unit switch (WPM, keys/min, keys/s). */
export function SpeedChip({ speed, unit, onUnit }: { speed: string; unit: SpeedUnit; onUnit: (u: SpeedUnit) => void }) {
  return (
    <span className="qm-chip ty-speed">
      <span className="ty-speed-value" aria-live="off">
        {speed}
      </span>
      <span className="ty-units" role="radiogroup" aria-label="Speed unit">
        {SPEED_UNITS.map((u) => (
          <button
            key={u}
            type="button"
            role="radio"
            aria-checked={unit === u}
            className={unit === u ? 'is-on' : undefined}
            title={SPEED_TITLE[u]}
            // Pointer-down keeps focus (and the phone keyboard) on the typing field.
            onPointerDown={(e) => {
              e.preventDefault();
              onUnit(u);
            }}
            onClick={() => onUnit(u)}
          >
            {SPEED_LABEL[u]}
          </button>
        ))}
      </span>
    </span>
  );
}

export interface TypingAreaProps {
  state: TypingState;
  started: boolean;
  running: boolean;
  /** Shown in the stage instead of the text, e.g. at the end. */
  done?: ReactNode;
  missKey: number;
  focused: boolean;
  inputRef: RefObject<HTMLInputElement | null>;
  handlers: InputHandlers;
  onFocusChange: (focused: boolean) => void;
  placeholder?: string;
}

/** The text to type, what comes next, and the typing field. Solo play and online races. */
export function TypingArea({ state, started, running, done, missKey, focused, inputRef, handlers, onFocusChange, placeholder }: TypingAreaProps) {
  const item = state.queue[0];
  const next = state.queue.slice(1, 1 + NEXT_COUNT[state.mode]);
  const hint = inputHint(state.lang);
  return (
    <>
      <div
        className="ty-stage"
        onPointerDown={(e) => {
          // Tapping the text keeps (or brings back) the keyboard.
          if (running) {
            e.preventDefault();
            inputRef.current?.focus();
          }
        }}
      >
        {done != null ? (
          done
        ) : started && item ? (
          <>
            {item.label ? <span className="ty-label">{item.label}</span> : null}
            <CurrentItem item={item} state={state} missKey={missKey} />
            {running && !focused ? <span className="ty-refocus">Click or tap here to keep typing</span> : null}
          </>
        ) : (
          <span className="ty-ready">READY</span>
        )}
      </div>
      <div className="ty-next" aria-label="Coming next">
        {(started && done == null ? next : []).map((n, i) => (
          <span key={`${state.totals.items}-${i}`} className="ty-next-item" style={{ '--i': i } as CSSProperties}>
            {n.text}
          </span>
        ))}
      </div>
      <input
        ref={inputRef}
        className="ty-input"
        type="text"
        aria-label="Type here"
        placeholder={placeholder ?? (running ? 'Type here…' : started ? 'Press N for a new round' : 'Press N or Start, then type')}
        disabled={!running}
        autoComplete="off"
        autoCorrect="off"
        autoCapitalize="off"
        spellCheck={false}
        enterKeyHint="next"
        onInput={handlers.onInput}
        onCompositionStart={handlers.onCompositionStart}
        onCompositionEnd={handlers.onCompositionEnd}
        onPaste={(e) => e.preventDefault()}
        onDrop={(e) => e.preventDefault()}
        onFocus={() => onFocusChange(true)}
        onBlur={() => onFocusChange(false)}
      />
      {hint ? <p className="ty-help muted small">{hint}</p> : null}
    </>
  );
}

export function Board(p: Props) {
  const { state, started, running, won, timeLeft, secondsLeft, speed, unit, onUnit, accuracy, missKey, focused, inputRef, handlers, onFocusChange } = p;
  return (
    <div className={`ty-board ty-${state.mode}${won ? ' is-won' : ''}${running && secondsLeft <= 10 ? ' is-low' : ''}`}>
      <div className="qm-top">
        <span className="qm-chip ty-mode-chip">
          {LANG_NAME[state.lang]} · {modeName(state.lang, state.mode).toLowerCase()}
        </span>
        <SpeedChip speed={speed} unit={unit} onUnit={onUnit} />
        <span className="qm-chip">{accuracy}%</span>
        <span className="qm-chip qm-clock" aria-label={`${secondsLeft} seconds left`}>
          {secondsLeft}s
        </span>
      </div>
      <div className="qm-timebar" aria-hidden>
        <span style={{ '--p': timeLeft } as CSSProperties} />
      </div>
      <TypingArea
        state={state}
        started={started}
        running={running}
        done={
          won ? (
            <span className="ty-done">
              Time! <small>{speed} {SPEED_LABEL[unit]} · {accuracy}% accuracy · N for a new round</small>
            </span>
          ) : null
        }
        missKey={missKey}
        focused={focused}
        inputRef={inputRef}
        handlers={handlers}
        onFocusChange={onFocusChange}
      />
    </div>
  );
}
