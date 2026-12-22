import { useCallback, useEffect, useRef, useState } from 'react';
import type { GameProps } from '../../core/games/types';
import { usePausableClock } from '../../core/session/usePausableClock';
import { Board, type Phase } from './Board';
import { cellAt, cellCenter, clampPoint, COLS, dealRound, FIELD_H, FIELD_W, judgeRound, nextCount, ROWS, summarize, trayOrder, type Placed, type Point, type RoundResult } from './engine';
import type { ObjectId } from './Objects';
import { studyMs, type WhereWasItSettings } from './settings';
import './wherewasit.css';

const LEAVE_MS = 600;
const RESULT_MS = 3500;
const KEY_STEP = 5;

export type Guesses = Record<string, { at: Point; cell: number }>;

export function WhereWasItGame({ settings, status, log, setStats, finish }: GameProps<WhereWasItSettings>) {
  const grid = settings.layout === 'grid';
  const [count, setCount] = useState(settings.objects);
  const [truth, setTruth] = useState<Placed[]>(() => dealRound(settings.objects, settings.layout));
  const [tray, setTray] = useState<ObjectId[]>([]);
  const [guesses, setGuesses] = useState<Guesses>({});
  const [selected, setSelected] = useState<ObjectId | null>(null);
  const [cursor, setCursor] = useState<Point>({ x: FIELD_W / 2, y: FIELD_H / 2 });
  const [showCursor, setShowCursor] = useState(false);
  const [phase, setPhaseRaw] = useState<Phase>('study');
  const [results, setResults] = useState<RoundResult[]>([]);
  const [round, setRound] = useState(1);
  const [left, setLeft] = useState(0);
  const now = usePausableClock(status);
  const r = useRef({ phase: 'study' as Phase, truth, count: settings.objects, round: 1, results: [] as RoundResult[], tray: [] as ObjectId[], guesses: {} as Guesses, deadline: 0, onDeadline: null as null | (() => void), started: false, redo: false });

  const setPhase = (p: Phase) => {
    r.current.phase = p;
    setPhaseRaw(p);
  };
  const setDeadline = useCallback(
    (ms: number, fn: (() => void) | null) => {
      r.current.deadline = now() + ms;
      r.current.onDeadline = fn;
    },
    [now],
  );

  useEffect(() => {
    const s = summarize(results);
    setStats([
      { key: 'round', label: 'Round', value: `${Math.min(round, settings.rounds)}/${settings.rounds}` },
      { key: 'objects', label: 'Objects', value: count },
      { key: 'right', label: 'Right', value: `${s.right}/${s.placed}` },
    ]);
  }, [results, round, count, settings.rounds, setStats]);

  const startPlacing = useCallback(() => {
    const cur = r.current;
    cur.tray = trayOrder(cur.truth);
    cur.guesses = {};
    setTray(cur.tray);
    setGuesses({});
    setSelected(cur.tray[0] ?? null);
    setPhase('place');
  }, []);

  const study = useCallback(
    (placed: Placed[]) => {
      const cur = r.current;
      cur.truth = placed;
      setTruth(placed);
      setTray([]);
      setGuesses({});
      setSelected(null);
      log('round_started', { n: cur.round, of: settings.rounds, objects: placed.length, studyMs: studyMs(placed.length, settings.studyPerObject) });
      setPhase('study');
      setDeadline(studyMs(placed.length, settings.studyPerObject), () => {
        setPhase('leaving');
        setDeadline(LEAVE_MS, startPlacing);
      });
    },
    [log, setDeadline, settings.rounds, settings.studyPerObject, startPlacing],
  );

  // Start, and pausing during the study: a new layout on resume, so the pause gives no extra look.
  useEffect(() => {
    const cur = r.current;
    if (status === 'running' && !cur.started) {
      cur.started = true;
      study(cur.truth);
    } else if (status === 'paused' && (cur.phase === 'study' || cur.phase === 'leaving')) {
      cur.redo = true;
    } else if (status === 'running' && cur.redo) {
      cur.redo = false;
      study(dealRound(cur.count, settings.layout));
    }
  }, [status, study, settings.layout]);

  // One ticker on the pausable clock drives every timed step.
  useEffect(() => {
    if (status !== 'running') return;
    const id = window.setInterval(() => {
      const cur = r.current;
      if (cur.phase === 'study') setLeft(Math.max(0, Math.ceil((cur.deadline - now()) / 1000)));
      if (cur.onDeadline && now() >= cur.deadline) {
        const fn = cur.onDeadline;
        cur.onDeadline = null;
        fn();
      }
    }, 40);
    return () => window.clearInterval(id);
  }, [status, now]);

  const commit = (tray: ObjectId[], guesses: Guesses) => {
    r.current.tray = tray;
    r.current.guesses = guesses;
    setTray(tray);
    setGuesses(guesses);
  };

  /** Puts an object at a point: in the grid, in the cell under it (an object already there goes back to the tray). */
  const place = useCallback(
    (id: ObjectId, p: Point) => {
      const cur = r.current;
      if (status !== 'running' || cur.phase !== 'place') return;
      let tray = cur.tray.filter((t) => t !== id);
      const guesses = { ...cur.guesses };
      if (grid) {
        const cell = cellAt(p);
        const other = Object.entries(guesses).find(([oid, g]) => oid !== id && g.cell === cell);
        if (other) {
          delete guesses[other[0]];
          tray = [...tray, other[0] as ObjectId];
        }
        guesses[id] = { cell, at: cellCenter(cell) };
      } else {
        const at = clampPoint(p);
        guesses[id] = { cell: cellAt(at), at };
      }
      commit(tray, guesses);
      setSelected(tray[0] ?? null);
    },
    [grid, status],
  );

  /** Sends a placed object back to the tray. */
  const unplace = useCallback(
    (id: ObjectId) => {
      const cur = r.current;
      if (status !== 'running' || cur.phase !== 'place' || !cur.guesses[id]) return;
      const guesses = { ...cur.guesses };
      delete guesses[id];
      commit([...cur.tray, id], guesses);
      setSelected(id);
    },
    [status],
  );

  const check = useCallback(() => {
    const cur = r.current;
    if (status !== 'running' || cur.phase !== 'place' || cur.tray.length) return;
    const res = judgeRound(settings.layout, cur.truth, cur.guesses);
    cur.results = [...cur.results, res];
    setResults(cur.results);
    setSelected(null);
    log('round_checked', {
      n: cur.round,
      objects: res.count,
      right: res.right,
      points: res.points,
      wrong: res.objects.filter((o) => !o.right).map((o) => o.id).join(', '),
    });
    setPhase('result');
    setDeadline(RESULT_MS, () => {
      if (cur.round >= settings.rounds) {
        const s = summarize(cur.results);
        setPhase('done');
        log('game_over', { right: s.right, placed: s.placed, points: s.points, bestPerfect: s.bestPerfect });
        finish({ result: 'won', stats: { points: s.points, right: s.right, placed: s.placed, accuracy: `${Math.round((s.right / Math.max(1, s.placed)) * 100)}%`, bestPerfect: s.bestPerfect || '—' } });
        return;
      }
      const n = settings.adaptive ? nextCount(res.count, res.right) : res.count;
      if (n !== res.count) log('count_change', { from: res.count, to: n });
      cur.count = n;
      cur.round += 1;
      setCount(n);
      setRound(cur.round);
      study(dealRound(n, settings.layout));
    });
  }, [finish, log, setDeadline, settings.adaptive, settings.layout, settings.rounds, status, study]);

  const skipResult = useCallback(() => {
    const cur = r.current;
    if (status !== 'running' || cur.phase !== 'result' || !cur.onDeadline) return;
    const fn = cur.onDeadline;
    cur.onDeadline = null;
    fn();
  }, [status]);

  const selectedRef = useRef(selected);
  selectedRef.current = selected;
  const cursorRef = useRef(cursor);
  const showCursorRef = useRef(showCursor);

  useEffect(() => {
    if (status !== 'running') return;
    const onKey = (e: KeyboardEvent) => {
      if (e.repeat && !e.key.startsWith('Arrow')) return;
      if (e.ctrlKey || e.metaKey || e.altKey) return;
      if (e.target instanceof Element && e.target.closest('input, select, textarea')) return;
      const cur = r.current;
      if (cur.phase === 'result' && e.key === 'Enter') {
        e.preventDefault();
        skipResult();
        return;
      }
      if (cur.phase !== 'place') return;
      const k = e.key;
      if (/^[1-9]$/.test(k) && Number(k) <= cur.tray.length) {
        e.preventDefault();
        setSelected(cur.tray[Number(k) - 1]);
      } else if (k.startsWith('Arrow')) {
        e.preventDefault();
        const c = cursorRef.current;
        let next: Point;
        if (grid) {
          const cell = cellAt(c);
          const col = cell % COLS;
          const row = Math.floor(cell / COLS);
          const nc = k === 'ArrowLeft' ? Math.max(0, col - 1) : k === 'ArrowRight' ? Math.min(COLS - 1, col + 1) : col;
          const nr = k === 'ArrowUp' ? Math.max(0, row - 1) : k === 'ArrowDown' ? Math.min(ROWS - 1, row + 1) : row;
          next = cellCenter(nr * COLS + nc);
        } else {
          const dx = k === 'ArrowLeft' ? -KEY_STEP : k === 'ArrowRight' ? KEY_STEP : 0;
          const dy = k === 'ArrowUp' ? -KEY_STEP : k === 'ArrowDown' ? KEY_STEP : 0;
          next = clampPoint({ x: c.x + dx, y: c.y + dy });
        }
        // Refs first, so an Enter right after an arrow uses the new spot even before the next render.
        cursorRef.current = next;
        showCursorRef.current = true;
        setCursor(next);
        setShowCursor(true);
      } else if (k === 'Enter' || k === ' ') {
        if (e.target instanceof Element && e.target.closest('.ww-board button')) return;
        e.preventDefault();
        const sel = selectedRef.current;
        if (sel && showCursorRef.current) place(sel, cursorRef.current);
        else if (!cur.tray.length) check();
      } else if (k === 'Backspace' || k === 'Delete') {
        const placedHere = Object.entries(cur.guesses).find(([, g]) => (grid ? g.cell === cellAt(cursorRef.current) : Math.hypot(g.at.x - cursorRef.current.x, g.at.y - cursorRef.current.y) < 6));
        if (placedHere) {
          e.preventDefault();
          unplace(placedHere[0] as ObjectId);
        }
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [status, grid, place, unplace, check, skipResult]);


  return (
    <Board
      phase={phase}
      layout={settings.layout}
      truth={truth}
      tray={tray}
      guesses={guesses}
      selected={selected}
      cursor={showCursor && phase === 'place' ? cursor : null}
      result={phase === 'result' || phase === 'done' ? (results[results.length - 1] ?? null) : null}
      results={results}
      round={round}
      rounds={settings.rounds}
      left={left}
      paused={status === 'paused'}
      started={status !== 'idle'}
      onSelect={setSelected}
      onPlace={place}
      onUnplace={unplace}
      onCheck={check}
      onNext={skipResult}
    />
  );
}
