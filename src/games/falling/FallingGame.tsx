import { useCallback, useEffect, useRef, useState } from 'react';
import type { GameProps } from '../../core/games/types';
import { usePausableClock } from '../../core/session/usePausableClock';
import { Board, type Burst, type KeyId } from './Board';
import { canAutoSubmit, createGame, currentLevel, dropText, fallMsFor, step, submit, summarize, type FallingState } from './engine';
import type { FallingSettings } from './settings';
import './falling.css';

/** Longest answer that can be typed. */
const MAX_DIGITS = 4;
/** How long a cleared drop's pop or a landed drop's splash stays on screen. */
const BURST_MS = 450;

export function FallingGame({ settings, status, log, setStats, finish }: GameProps<FallingSettings>) {
  const [state, setState] = useState(() => createGame(settings));
  const [entry, setEntry] = useState('');
  /** Game time (ms since Start, pausable) that the drops are drawn at. */
  const [clock, setClock] = useState(0);
  const [bursts, setBursts] = useState<Burst[]>([]);
  const [wrongKey, setWrongKey] = useState(0);
  const stateRef = useRef<FallingState>(state);
  const entryRef = useRef('');
  const statusRef = useRef(status);
  statusRef.current = status;
  const now = usePausableClock(status);
  const startedAt = useRef<number | null>(null);
  const over = useRef(false);
  const burstTimers = useRef<number[]>([]);

  const commit = (next: FallingState) => {
    stateRef.current = next;
    setState(next);
  };
  const setTyped = (value: string) => {
    entryRef.current = value;
    setEntry(value);
  };
  const gameTime = useCallback(() => (startedAt.current == null ? 0 : now() - startedAt.current), [now]);

  const addBurst = useCallback((b: Omit<Burst, 'key'>) => {
    const key = performance.now() + Math.random();
    setBursts((list) => [...list, { ...b, key }]);
    burstTimers.current.push(window.setTimeout(() => setBursts((list) => list.filter((x) => x.key !== key)), BURST_MS));
  }, []);
  useEffect(() => () => burstTimers.current.forEach((id) => window.clearTimeout(id)), []);

  useEffect(() => {
    if (status === 'running' && startedAt.current == null) {
      startedAt.current = now();
      log('round_started', { ops: settings.ops, fallMs: stateRef.current.startFallMs, lives: settings.lives });
    }
  }, [status, now, log, settings.ops, settings.lives]);

  const endGame = useCallback(
    (s: FallingState) => {
      if (over.current) return;
      over.current = true;
      const sum = summarize(s);
      log('game_over', { cleared: sum.cleared, maxLevel: sum.maxLevel });
      finish({
        result: 'won',
        stats: {
          cleared: sum.cleared,
          missed: sum.missed,
          wrong: sum.wrong,
          accuracy: sum.accuracy,
          basePoints: sum.basePoints,
          earlyPoints: sum.earlyPoints,
          maxLevel: sum.maxLevel,
          meanTimeMs: sum.cleared ? sum.meanTimeMs : '—',
        },
      });
    },
    [finish, log],
  );

  // Every animation frame: move the clock on, land and spawn drops. Stops while paused, and the clock with it.
  useEffect(() => {
    if (status !== 'running') return;
    let frame = 0;
    const loop = () => {
      if (over.current) return;
      const t = gameTime();
      const r = step(stateRef.current, t);
      if (r.state !== stateRef.current) {
        const prev = stateRef.current;
        commit(r.state);
        r.landed.forEach((m, i) => {
          log('landed', { text: m.text, level: m.level, livesLeft: prev.livesLeft - i - 1 });
          const drop = prev.drops.find((d) => d.id === m.dropId);
          if (drop) addBurst({ kind: 'landed', lane: drop.lane, depth: 1, text: dropText(drop.problem) });
        });
        if (r.state.over) {
          setClock(t);
          endGame(r.state);
          return;
        }
      }
      setClock(t);
      frame = requestAnimationFrame(loop);
    };
    frame = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(frame);
  }, [status, gameTime, log, addBurst, endGame]);

  useEffect(() => {
    const sum = summarize(state);
    setStats([
      { key: 'level', label: 'Level', value: currentLevel(state) },
      { key: 'cleared', label: 'Cleared', value: sum.cleared },
      { key: 'lives', label: 'Lives', value: `${state.livesLeft}/${state.lives}` },
      { key: 'onScreen', label: 'Falling', value: state.drops.length },
    ]);
  }, [state, setStats]);

  const send = useCallback(
    (value: string) => {
      const prev = stateRef.current;
      const t = gameTime();
      const r = submit(prev, Number(value), t);
      if (r.outcome === 'ignored') return;
      setTyped('');
      commit(r.state);
      if (r.outcome === 'wrong') {
        log('wrong', { given: Number(value) });
        setWrongKey(performance.now());
        return;
      }
      const rec = r.record!;
      const drop = prev.drops.find((d) => d.id === rec.dropId);
      log('cleared', { text: rec.text, level: rec.level, depth: rec.depth, timeMs: rec.timeMs });
      if (drop) addBurst({ kind: 'cleared', lane: drop.lane, depth: rec.depth, text: dropText(drop.problem) });
      const before = currentLevel(prev);
      const after = currentLevel(r.state);
      if (after > before) log('level_up', { level: after, fallMs: fallMsFor(r.state.startFallMs, after) });
    },
    [addBurst, gameTime, log],
  );

  const onKey = useCallback(
    (key: KeyId) => {
      if (statusRef.current !== 'running' || over.current) return;
      const cur = entryRef.current;
      if (key === 'back') return setTyped(cur.slice(0, -1));
      if (key === 'enter') {
        if (cur) send(cur);
        return;
      }
      if (cur.length >= MAX_DIGITS) return;
      const next = cur === '0' ? key : cur + key;
      setTyped(next);
      // A right answer goes straight away, unless it could be the start of another drop's longer answer.
      if (canAutoSubmit(stateRef.current, next)) send(next);
    },
    [send],
  );

  // An entry held back as the start of a longer answer goes once that longer drop has gone (landed or cleared).
  useEffect(() => {
    if (status === 'running' && !over.current && canAutoSubmit(state, entryRef.current)) send(entryRef.current);
  }, [status, state, send]);

  // Keyboard: digits (top row or numpad), Backspace, Enter.
  useEffect(() => {
    if (status !== 'running') return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.ctrlKey || e.metaKey || e.altKey) return;
      const target = e.target as HTMLElement | null;
      if (target?.closest('input, select, textarea')) return;
      let key: KeyId | null = null;
      if (/^[0-9]$/.test(e.key)) key = e.key as KeyId;
      else if (e.key === 'Backspace') key = 'back';
      else if (e.key === 'Enter') key = 'enter';
      if (!key) return;
      // Enter on a focused button would also click it; the window handler answers instead.
      e.preventDefault();
      onKey(key);
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [status, onKey]);

  return (
    <Board
      state={state}
      clock={clock}
      entry={entry}
      bursts={bursts}
      wrongKey={wrongKey}
      started={status !== 'idle' && status !== 'stopped'}
      won={status === 'finished'}
      onKey={onKey}
    />
  );
}
