import { useCallback, useEffect, useRef, useState, type CompositionEvent, type FormEvent } from 'react';
import type { GameProps } from '../../core/games/types';
import { usePausableClock } from '../../core/session/usePausableClock';
import { Board, type InputHandlers } from './Board';
import { clearBuffer, createGame, rates, typeText, type ItemDone, type TypingState } from './engine';
import type { TypingSettings } from './settings';
import { loadSpeedUnit, saveSpeedUnit, speed, SPEED_LABEL, type SpeedUnit } from './speed';
import './typing.css';

const isAscii = (s: string) => /^[\x20-\x7e]*$/.test(s);

/** An IME composition in progress: the state before it, and the ASCII letters already taken from it. */
interface Composition {
  snapshot: TypingState;
  fed: string;
}

export function TypingGame({ settings, status, log, setStats, finish }: GameProps<TypingSettings>) {
  const [state, setState] = useState(() => createGame(settings));
  const stateRef = useRef(state);
  const durationMs = settings.durationSec * 1000;
  const [remainingMs, setRemainingMs] = useState(durationMs);
  const [missKey, setMissKey] = useState(0);
  const [focused, setFocused] = useState(false);
  const [unit, setUnitState] = useState<SpeedUnit>(loadSpeedUnit);
  const setUnit = useCallback((u: SpeedUnit) => {
    setUnitState(u);
    saveSpeedUnit(u);
  }, []);
  const inputRef = useRef<HTMLInputElement>(null);
  const statusRef = useRef(status);
  statusRef.current = status;
  const now = usePausableClock(status);
  const startedAt = useRef<number | null>(null);
  const itemStartedAt = useRef(0);
  /** Items already logged, so an item retyped after an IME commit is not logged twice. */
  const logged = useRef(0);
  const comp = useRef<Composition | null>(null);
  const over = useRef(false);

  // Before Start the board is a preview: deal new items when the settings change.
  const idle = status === 'idle';
  useEffect(() => {
    if (!idle) return;
    const s = createGame(settings);
    stateRef.current = s;
    setState(s);
    setRemainingMs(settings.durationSec * 1000);
  }, [idle, settings.lang, settings.mode, settings.durationSec]);

  useEffect(() => {
    if (status === 'running' && startedAt.current == null) {
      startedAt.current = now();
      itemStartedAt.current = startedAt.current;
      log('round_started', { lang: settings.lang, mode: settings.mode, durationSec: settings.durationSec });
    }
    // Keep the keyboard on the game while it runs (also after Resume).
    if (status === 'running') inputRef.current?.focus();
  }, [status, log, now, settings]);

  const endRound = useCallback(() => {
    if (over.current) return;
    over.current = true;
    const t = stateRef.current.totals;
    const r = rates(t, durationMs);
    const keysPerMin = speed(t.keys, durationMs, 'kpm');
    const keysPerSec = speed(t.keys, durationMs, 'kps');
    log('time_up', { wpm: r.wpm, keysPerMin, keysPerSec, cpm: r.cpm, accuracy: r.accuracy, items: t.items, misses: t.misses });
    finish({
      result: 'won',
      stats: { ...t, wpm: r.wpm, keysPerMin, keysPerSec, cpm: r.cpm, accuracy: r.accuracy },
    });
  }, [finish, log, durationMs]);

  // Countdown on the pausable clock, so Pause freezes the time left.
  useEffect(() => {
    if (status !== 'running') return;
    const tick = () => {
      if (startedAt.current == null) return;
      const left = Math.max(0, durationMs - (now() - startedAt.current));
      setRemainingMs(left);
      if (left <= 0) endRound();
    };
    tick();
    const id = window.setInterval(tick, 100);
    return () => window.clearInterval(id);
  }, [status, now, durationMs, endRound]);

  const secondsLeft = Math.ceil(remainingMs / 1000);
  const elapsedMs = durationMs - remainingMs;
  const idleNow = status === 'idle';
  const accuracy = idleNow ? 100 : rates(state.totals, elapsedMs).accuracy;
  const speedValue = idleNow ? 0 : speed(state.totals.keys, elapsedMs, unit);
  const speedShown = unit === 'kps' ? speedValue.toFixed(1) : String(speedValue);

  useEffect(() => {
    const t = state.totals;
    setStats([
      { key: 'speed', label: SPEED_LABEL[unit], value: speedShown },
      { key: 'accuracy', label: 'Accuracy', value: `${accuracy}%` },
      { key: 'items', label: 'Done', value: t.items },
      { key: 'misses', label: 'Mistakes', value: t.misses },
    ]);
  }, [state.totals, speedShown, unit, accuracy, setStats]);

  const logDone = useCallback(
    (d: ItemDone, n: number) => {
      if (n <= logged.current) return;
      logged.current = n;
      const t = now();
      log('item', { n, text: d.item.text, mistakes: d.mistakes, keys: d.item.keys, ms: Math.round(t - itemStartedAt.current) });
      itemStartedAt.current = t;
    },
    [log, now],
  );

  /** Types text into the game; `reset` drops half-typed letters first (an IME commit). */
  const apply = useCallback(
    (text: string, reset = false) => {
      if (statusRef.current !== 'running' || over.current || !text) return;
      const start = reset ? clearBuffer(stateRef.current) : stateRef.current;
      const r = typeText(start, text);
      for (const x of r.results) if (x.done) logDone(x.done, x.state.totals.items);
      if (r.results.some((x) => x.kind === 'miss')) setMissKey((k) => k + 1);
      stateRef.current = r.state;
      setState(r.state);
    },
    [logDone],
  );

  // Keys pressed while the typing field has lost focus (a click elsewhere, Esc) go to the text, not
  // to the page's shortcuts: capture runs before the shell's N / P / X / S listener.
  useEffect(() => {
    if (status !== 'running') return;
    const onKey = (e: KeyboardEvent) => {
      const input = inputRef.current;
      if (!input || e.target === input || e.ctrlKey || e.metaKey || e.altKey || e.key.length !== 1) return;
      if ((e.target as HTMLElement | null)?.closest?.('input, select, textarea, [contenteditable="true"]')) return;
      e.preventDefault();
      e.stopPropagation();
      input.focus();
      if (!e.repeat) apply(e.key);
    };
    window.addEventListener('keydown', onKey, true);
    return () => window.removeEventListener('keydown', onKey, true);
  }, [status, apply]);

  // The input is cleared after every keystroke. IME compositions are watched as they grow: plain
  // letters (romaji, pinyin, or a phone keyboard's word) are taken right away; if the IME then
  // turns them into kana or hanzi, the game goes back to where the composition began and takes those.
  const handlers: InputHandlers = {
    onInput: (e: FormEvent<HTMLInputElement>) => {
      const el = e.currentTarget;
      const c = comp.current;
      if (c || (e.nativeEvent as InputEvent).isComposing) {
        if (!c) return;
        const v = stripSeparators(el.value, stateRef.current);
        if (!isAscii(v)) return;
        if (v.startsWith(c.fed)) apply(v.slice(c.fed.length));
        c.fed = v;
        return;
      }
      const v = el.value;
      el.value = '';
      apply(v);
    },
    onCompositionStart: () => {
      comp.current = { snapshot: stateRef.current, fed: '' };
    },
    onCompositionEnd: (e: CompositionEvent<HTMLInputElement>) => {
      const el = e.currentTarget;
      const c = comp.current;
      comp.current = null;
      const raw = el.value || e.data || '';
      el.value = '';
      if (!c) return apply(raw);
      const v = stripSeparators(raw, stateRef.current);
      if (isAscii(v)) {
        if (v.startsWith(c.fed)) apply(v.slice(c.fed.length));
        return;
      }
      if (c.fed && statusRef.current === 'running') {
        stateRef.current = c.snapshot;
        setState(c.snapshot);
      }
      apply(raw, true);
    },
  };

  return (
    <Board
      state={state}
      started={status !== 'idle'}
      running={status === 'running'}
      won={status === 'finished'}
      timeLeft={remainingMs / durationMs}
      secondsLeft={secondsLeft}
      speed={speedShown}
      unit={unit}
      onUnit={setUnit}
      accuracy={accuracy}
      missKey={missKey}
      focused={focused}
      inputRef={inputRef}
      handlers={handlers}
      onFocusChange={setFocused}
    />
  );
}

/** Pinyin IMEs show syllables split by ' or spaces; those are not typed keys. */
function stripSeparators(value: string, s: TypingState): string {
  return s.lang === 'chinese' ? value.replace(/['\s]/g, '') : value;
}
