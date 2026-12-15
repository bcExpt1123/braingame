import type { CSSProperties, RefObject } from 'react';
import { liveHint, type Item, type TypingState } from './engine';
import { inputHint, LANG_NAME, modeName } from './settings';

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
  wpm: number;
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

export function Board(p: Props) {
  const { state, started, running, won, timeLeft, secondsLeft, wpm, accuracy, missKey, focused, inputRef, handlers, onFocusChange } = p;
  const item = state.queue[0];
  const next = state.queue.slice(1, 1 + NEXT_COUNT[state.mode]);
  const hint = inputHint(state.lang);
  return (
    <div className={`ty-board ty-${state.mode}${won ? ' is-won' : ''}${running && secondsLeft <= 10 ? ' is-low' : ''}`}>
      <div className="qm-top">
        <span className="qm-chip">
          {LANG_NAME[state.lang]} · {modeName(state.lang, state.mode).toLowerCase()}
        </span>
        <span className="qm-chip">{wpm} WPM</span>
        <span className="qm-chip">{accuracy}%</span>
        <span className="qm-chip qm-clock" aria-label={`${secondsLeft} seconds left`}>
          {secondsLeft}s
        </span>
      </div>
      <div className="qm-timebar" aria-hidden>
        <span style={{ '--p': timeLeft } as CSSProperties} />
      </div>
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
        {won ? (
          <span className="ty-done">
            Time! <small>{wpm} WPM · {accuracy}% accuracy · N for a new round</small>
          </span>
        ) : started ? (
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
        {(started && !won ? next : []).map((n, i) => (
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
        placeholder={running ? 'Type here…' : started ? 'Press N for a new round' : 'Press N or Start, then type'}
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
    </div>
  );
}
