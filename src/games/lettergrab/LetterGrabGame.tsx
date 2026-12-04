import { useCallback, useEffect, useRef, useState } from 'react';
import type { GameProps } from '../../core/games/types';
import { usePausableClock } from '../../core/session/usePausableClock';
import { Board, type Feedback } from './Board';
import { allFound, createGame, findPath, isAdjacent, missedWords, submit, summarize, type LetterGrabState } from './engine';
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
  /** A drag is in progress, and whether it has moved past its first cell. */
  const drag = useRef<{ moved: boolean } | null>(null);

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
      drag.current = null;
      setPathBoth([]);
      setTypedBoth('');
      const s = stateRef.current;
      const sum = summarize(s);
      if (reason === 'time_up') setRemainingMs(0);
      log(reason, { found: sum.found, total: sum.total, points: sum.points, missed: missedWords(s).slice(0, 30).join(' ') });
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

  // A drag is dropped when the game pauses; the letters stay picked.
  useEffect(() => {
    if (status !== 'running') drag.current = null;
  }, [status]);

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

  const onCellDown = useCallback(
    (cell: number) => {
      if (!canPlay()) return;
      setTypedBoth('');
      const p = pathRef.current;
      const last = p[p.length - 1];
      if (p.length > 0 && cell === last && !drag.current) {
        // Tapping the last letter again sends the word built by taps.
        send(p);
        return;
      }
      if (p.length > 0 && !p.includes(cell) && isAdjacent(last, cell, state.grid.size)) setPathBoth([...p, cell]);
      else setPathBoth([cell]);
      drag.current = { moved: false };
    },
    [send, setPathBoth, setTypedBoth, state.grid.size],
  );

  const onCellEnter = useCallback(
    (cell: number) => {
      if (!drag.current || !canPlay()) return;
      const p = pathRef.current;
      const last = p[p.length - 1];
      if (cell === last) return;
      if (p.length >= 2 && cell === p[p.length - 2]) {
        // Sliding back onto the letter before takes the last one off.
        setPathBoth(p.slice(0, -1));
        drag.current.moved = true;
      } else if (!p.includes(cell) && isAdjacent(last, cell, state.grid.size)) {
        setPathBoth([...p, cell]);
        drag.current.moved = true;
      }
    },
    [setPathBoth, state.grid.size],
  );

  const onDragEnd = useCallback(() => {
    const d = drag.current;
    drag.current = null;
    // A drag sends its word on release. A tap leaves the letter picked, to build a word tap by tap.
    if (d?.moved && pathRef.current.length > 0) send(pathRef.current);
  }, [send]);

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
        const t = (typedRef.current + e.key.toLowerCase()).slice(0, MAX_TYPED);
        setTypedBoth(t);
        setPathBoth(findPath(grid, t) ?? []);
      } else if (e.key === 'Backspace') {
        e.preventDefault();
        if (typedRef.current) {
          const t = typedRef.current.slice(0, -1);
          setTypedBoth(t);
          setPathBoth(t ? (findPath(grid, t) ?? []) : []);
        } else setPathBoth(pathRef.current.slice(0, -1));
      } else if (e.key === 'Escape') {
        setTypedBoth('');
        setPathBoth([]);
      } else if (e.key === 'Enter') {
        e.preventDefault();
        if (pathRef.current.length > 0 && (!typedRef.current || pathRef.current.length === typedRef.current.length)) send(pathRef.current);
        else if (typedRef.current) {
          log('word', { word: typedRef.current.toUpperCase(), result: 'not_in_grid', points: 0 });
          setFeedback({ result: 'not_in_grid', word: typedRef.current, points: 0, path: [], key: performance.now() });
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
      onCellDown={onCellDown}
      onCellEnter={onCellEnter}
      onDragEnd={onDragEnd}
      onSend={() => send(pathRef.current)}
      onClear={() => {
        setTypedBoth('');
        setPathBoth([]);
      }}
    />
  );
}
