import { useCallback, useEffect, useRef, useState } from 'react';
import type { GameProps } from '../../core/games/types';
import { usePausableClock } from '../../core/session/usePausableClock';
import { Board, type Feedback } from './Board';
import { allFound, createGame, findPath, isAdjacent, missedWords, recordMiss, submit, summarize, type LetterGrabState } from './engine';
import type { LetterGrabSettings } from './settings';
import './lettergrab.css';

const TICK_MS = 100;
/** Longest a typed word can be: no list word is longer. */
const MAX_TYPED = 8;

export function LetterGrabGame({ settings, status, log, setStats, finish }: GameProps<LetterGrabSettings>) {
  const [state, setState] = useState(() => createGame(settings));
  const [path, setPath] = useState<number[]>([]);
  const [typed, setTyped] = useState('');
  const [feedback, setFeedback] = useState<Feedback | null>(null);
  const durationMs = settings.durationSec * 1000;
  const [remainingMs, setRemainingMs] = useState(durationMs);
  const stateRef = useRef<LetterGrabState>(state);
  const pathRef = useRef<number[]>([]);
  const typedRef = useRef('');
  const statusRef = useRef(status);
  statusRef.current = status;
  const now = usePausableClock(status);
  const startedAt = useRef<number | null>(null);
  const over = useRef(false);
  /**
   * The press in progress, if any: which pointer, the cell pressed, the tapped letters before it,
   * and whether it has turned into a drag. Only this pointer is listened to until it ends.
   */
  const press = useRef<{ pointerId: number; cell: number; base: number[]; dragging: boolean } | null>(null);
  /** The picked letters were built by taps (not typed): only then does a tap add to them. */
  const tapBuilt = useRef(false);

  const setPathBoth = useCallback((p: number[]) => {
    pathRef.current = p;
    setPath(p);
  }, []);
  const setTypedBoth = useCallback((t: string) => {
    typedRef.current = t;
    setTyped(t);
  }, []);

  useEffect(() => {
    if (status === 'running' && startedAt.current == null) {
      startedAt.current = now();
      const s = stateRef.current;
      log('round_started', { size: settings.size, durationSec: settings.durationSec, minLength: settings.minLength, words: s.words.length, letters: s.grid.letters.join('').toUpperCase() });
    }
  }, [status, now, log, settings.size, settings.durationSec, settings.minLength]);

  const endRound = useCallback(
    (reason: 'time_up' | 'all_found') => {
      if (over.current) return;
      over.current = true;
      press.current = null;
      setPathBoth([]);
      setTypedBoth('');
      const s = stateRef.current;
      const sum = summarize(s);
      if (reason === 'time_up') setRemainingMs(0);
      log(reason, { found: sum.found, total: sum.total, points: sum.points, missed: missedWords(s).join(' ') });
      finish({
        result: 'won',
        stats: {
          found: sum.found,
          total: sum.total,
          coverage: sum.coverage,
          points: sum.points,
          longest: sum.longest || '—',
          misses: sum.misses,
        },
      });
    },
    [finish, log, setPathBoth, setTypedBoth],
  );

  useEffect(() => {
    if (status !== 'running') return;
    const tick = () => {
      if (over.current || startedAt.current == null) return;
      const left = Math.max(0, durationMs - (now() - startedAt.current));
      setRemainingMs(left);
      if (left <= 0) endRound('time_up');
    };
    tick();
    const id = window.setInterval(tick, TICK_MS);
    return () => window.clearInterval(id);
  }, [status, now, durationMs, endRound]);

  // Pausing cancels a press in progress: the letters tapped before it stay picked, a half-drawn drag goes.
  useEffect(() => {
    if (status === 'running' || !press.current) return;
    setPathBoth(press.current.base);
    press.current = null;
  }, [status, setPathBoth]);

  useEffect(() => {
    const s = summarize(state);
    setStats([
      { key: 'found', label: 'Words', value: `${s.found}/${s.total}` },
      { key: 'points', label: 'Points', value: s.points },
      { key: 'longest', label: 'Longest', value: s.longest ? s.longest.toUpperCase() : '—' },
    ]);
  }, [state, setStats]);

  const canPlay = () => statusRef.current === 'running' && !over.current;

  const send = useCallback(
    (p: number[]) => {
      if (!canPlay() || p.length === 0 || startedAt.current == null) return;
      const t = now() - startedAt.current;
      if (t >= durationMs) return endRound('time_up');
      const r = submit(stateRef.current, p, t);
      stateRef.current = r.state;
      setState(r.state);
      setPathBoth([]);
      setTypedBoth('');
      tapBuilt.current = false;
      if (r.result === 'invalid') return;
      // One- and two-letter swipes are slips: no message, no log line.
      if (r.word.length >= 3 || r.result === 'found') {
        log('word', { word: r.word.toUpperCase(), result: r.result, points: r.points });
        setFeedback({ result: r.result, word: r.word, points: r.points, path: p, key: performance.now() });
      }
      if (allFound(r.state)) endRound('all_found');
    },
    [durationMs, endRound, log, now, setPathBoth, setTypedBoth],
  );

  const onPressStart = useCallback(
    (pointerId: number, cell: number): boolean => {
      if (!canPlay() || press.current) return false;
      const base = tapBuilt.current ? pathRef.current : [];
      if (!tapBuilt.current) setTypedBoth('');
      press.current = { pointerId, cell, base, dragging: false };
      // Show the letter right away. Whether this press is a tap or the start of a drag is known on the first move or on release.
      const last = base[base.length - 1];
      if (!(base.length && cell === last)) {
        setPathBoth(base.length && !base.includes(cell) && isAdjacent(last, cell, state.grid.size) ? [...base, cell] : [cell]);
      }
      return true;
    },
    [setPathBoth, setTypedBoth, state.grid.size],
  );

  const onPressMove = useCallback(
    (pointerId: number, cell: number) => {
      const pr = press.current;
      if (!pr || pr.pointerId !== pointerId || !canPlay()) return;
      if (!pr.dragging) {
        if (cell === pr.cell) return;
        // The press became a drag: it spells a new word from the pressed letter, whatever was tapped before.
        pr.dragging = true;
        tapBuilt.current = false;
        setPathBoth([pr.cell]);
      }
      const p = pathRef.current;
      const last = p[p.length - 1];
      if (cell === last) return;
      if (p.length >= 2 && cell === p[p.length - 2]) setPathBoth(p.slice(0, -1)); // sliding back takes the last letter off
      else if (!p.includes(cell) && isAdjacent(last, cell, state.grid.size)) setPathBoth([...p, cell]);
    },
    [setPathBoth, state.grid.size],
  );

  const onPressEnd = useCallback(
    (pointerId: number, cancelled: boolean) => {
      const pr = press.current;
      if (!pr || pr.pointerId !== pointerId) return;
      press.current = null;
      if (cancelled) {
        // A cancelled pointer (a system gesture, say) sends nothing; the tapped letters before it stay.
        setPathBoth(pr.base);
        tapBuilt.current = pr.base.length > 0;
        return;
      }
      if (pr.dragging) {
        send(pathRef.current);
        return;
      }
      const last = pr.base[pr.base.length - 1];
      if (pr.base.length && pr.cell === last) {
        // Tapping the last letter again sends a tapped word, or un-picks a single letter.
        if (pr.base.length >= 2) send(pr.base);
        else {
          setPathBoth([]);
          tapBuilt.current = false;
        }
        return;
      }
      tapBuilt.current = true;
    },
    [send, setPathBoth],
  );

  // Typing: letters pick the first path that spells them, Enter sends, Backspace and Escape edit.
  useEffect(() => {
    if (status !== 'running') return;
    const onKey = (e: KeyboardEvent) => {
      if (e.ctrlKey || e.metaKey || e.altKey) return;
      const target = e.target as HTMLElement | null;
      if (target?.closest('input, select, textarea')) return;
      const grid = stateRef.current.grid;
      if (/^[a-zA-Z]$/.test(e.key)) {
        e.preventDefault();
        if (e.repeat || press.current) return;
        tapBuilt.current = false;
        const t = (typedRef.current + e.key.toLowerCase()).slice(0, MAX_TYPED);
        setTypedBoth(t);
        setPathBoth(findPath(grid, t) ?? []);
      } else if (e.key === 'Backspace') {
        e.preventDefault();
        if (typedRef.current) {
          const t = typedRef.current.slice(0, -1);
          setTypedBoth(t);
          setPathBoth(t ? (findPath(grid, t) ?? []) : []);
        } else if (!press.current) setPathBoth(pathRef.current.slice(0, -1));
      } else if (e.key === 'Escape') {
        if (press.current) return;
        tapBuilt.current = false;
        setTypedBoth('');
        setPathBoth([]);
      } else if (e.key === 'Enter') {
        e.preventDefault();
        if (e.repeat || press.current) return;
        const t = typedRef.current;
        if (pathRef.current.length > 0 && (!t || pathRef.current.length === t.length)) send(pathRef.current);
        else if (t) {
          // Same rule as a swipe: one or two letters are a slip; longer counts as a miss.
          if (t.length >= 3 && canPlay()) {
            stateRef.current = recordMiss(stateRef.current, t);
            setState(stateRef.current);
            log('word', { word: t.toUpperCase(), result: 'not_in_grid', points: 0 });
            setFeedback({ result: 'not_in_grid', word: t, points: 0, path: [], key: performance.now() });
          }
          setTypedBoth('');
          setPathBoth([]);
        }
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [status, send, log, setPathBoth, setTypedBoth]);

  const started = status !== 'idle' && status !== 'stopped';
  const won = status === 'finished';
  return (
    <Board
      state={state}
      path={path}
      typed={typed}
      started={started}
      won={won}
      feedback={feedback}
      timeLeft={remainingMs / durationMs}
      secondsLeft={Math.ceil(remainingMs / 1000)}
      onPressStart={onPressStart}
      onPressMove={onPressMove}
      onPressEnd={onPressEnd}
      onSend={() => send(pathRef.current)}
      onClear={() => {
        tapBuilt.current = false;
        setTypedBoth('');
        setPathBoth([]);
      }}
    />
  );
}
