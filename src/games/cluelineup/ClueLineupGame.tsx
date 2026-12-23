import { useCallback, useEffect, useRef, useState } from 'react';
import type { GameProps } from '../../core/games/types';
import { usePausableClock } from '../../core/session/usePausableClock';
import { Board, type Phase, type Selected } from './Board';
import { brokenClues, clueText, isSolved, makePuzzle, summarize, type Puzzle, type PuzzleResult } from './engine';
import { ITEMS } from './items';
import type { ClueLineupSettings } from './settings';
import './cluelineup.css';

const name = (i: number) => ITEMS[i].name;
const lineupText = (l: readonly (number | null)[]) => l.map((x) => (x == null ? '_' : name(x))).join(' ');

export function ClueLineupGame({ settings, status, log, setStats, finish }: GameProps<ClueLineupSettings>) {
  const [puzzle, setPuzzle] = useState<Puzzle>(() => makePuzzle(settings.items, settings.clues));
  const [phase, setPhase] = useState<Phase>('hold');
  const [lineup, setLineup] = useState<(number | null)[]>(() => Array(settings.items).fill(null));
  const [selected, setSelected] = useState<Selected>(null);
  const [broken, setBroken] = useState<number[]>([]);
  const [results, setResults] = useState<PuzzleResult[]>([]);
  const now = usePausableClock(status);
  const r = useRef({ puzzle, phase: 'hold' as Phase, lineup, wrong: 0, startedAt: 0, results: [] as PuzzleResult[], logged: false });
  const statusRef = useRef(status);
  statusRef.current = status;

  const setP = (p: Phase) => {
    r.current.phase = p;
    setPhase(p);
  };
  const setL = (l: (number | null)[]) => {
    r.current.lineup = l;
    setLineup(l);
    setBroken([]);
  };

  const logPuzzle = useCallback(
    (p: Puzzle, no: number) => log('puzzle', { puzzle: no, clues: p.clues.map((c) => clueText(c, p.n, name)).join(' · ') }),
    [log],
  );

  useEffect(() => {
    const cur = r.current;
    if (status === 'running' && cur.phase === 'hold') {
      if (!cur.logged) {
        cur.logged = true;
        log('game_started', { items: settings.items, clues: settings.clues, puzzles: settings.puzzles });
      }
      cur.startedAt = now();
      logPuzzle(cur.puzzle, 1);
      setP('solve');
    }
  }, [status, now, log, logPuzzle, settings.items, settings.clues, settings.puzzles]);

  const record = useCallback(
    (solved: boolean) => {
      const cur = r.current;
      const res: PuzzleResult = { solved, wrongChecks: cur.wrong, timeMs: Math.round(now() - cur.startedAt), clues: cur.puzzle.clues.length };
      cur.results = [...cur.results, res];
      setResults(cur.results);
      return res;
    },
    [now],
  );

  const place = useCallback((i: number, item: number) => {
    const l = [...r.current.lineup];
    const from = l.indexOf(item);
    if (from >= 0) l[from] = l[i];
    l[i] = item;
    setL(l);
  }, []);

  const onTray = useCallback(
    (item: number) => {
      if (statusRef.current !== 'running' || r.current.phase !== 'solve') return;
      const l = r.current.lineup;
      if (l.includes(item)) return;
      const target = selected?.i ?? l.indexOf(null);
      if (target < 0) return;
      place(target, item);
      setSelected(null);
    },
    [place, selected],
  );

  const onSlot = useCallback(
    (i: number) => {
      if (statusRef.current !== 'running' || r.current.phase !== 'solve') return;
      const l = r.current.lineup;
      if (selected == null) return setSelected({ kind: 'slot', i });
      if (selected.i === i) {
        // Tapping the picked spot again takes its item back.
        if (l[i] != null) setL(l.map((x, j) => (j === i ? null : x)));
        return setSelected(null);
      }
      const next = [...l];
      [next[i], next[selected.i]] = [next[selected.i], next[i]];
      setL(next);
      setSelected(null);
    },
    [selected],
  );

  const onCheck = useCallback(() => {
    const cur = r.current;
    if (statusRef.current !== 'running' || cur.phase !== 'solve' || cur.lineup.includes(null)) return;
    const l = cur.lineup as number[];
    if (isSolved(cur.puzzle, l)) {
      const res = record(true);
      log('check', { puzzle: cur.results.length, lineup: lineupText(l), correct: true, timeMs: res.timeMs, wrongChecks: res.wrongChecks });
      setSelected(null);
      setP('solved');
      return;
    }
    cur.wrong++;
    const b = brokenClues(cur.puzzle, l);
    setBroken(b);
    log('check', { puzzle: cur.results.length + 1, lineup: lineupText(l), correct: false, broken: b.length });
  }, [log, record]);

  const onShow = useCallback(() => {
    const cur = r.current;
    if (statusRef.current !== 'running' || cur.phase !== 'solve') return;
    const res = record(false);
    log('shown', { puzzle: cur.results.length, answer: lineupText(cur.puzzle.solution), timeMs: res.timeMs, wrongChecks: res.wrongChecks });
    setL([...cur.puzzle.solution]);
    setSelected(null);
    setP('shown');
  }, [log, record]);

  const onNext = useCallback(() => {
    const cur = r.current;
    if (statusRef.current !== 'running' || (cur.phase !== 'solved' && cur.phase !== 'shown')) return;
    if (cur.results.length >= settings.puzzles) {
      setP('done');
      const s = summarize(cur.results);
      finish({ result: 'won', stats: { solved: s.solved, puzzles: s.puzzles, wrongChecks: s.wrongChecks, medianSec: s.solved ? Math.round(s.medianMs / 100) / 10 : '—' } });
      return;
    }
    const p = makePuzzle(settings.items, settings.clues);
    cur.puzzle = p;
    cur.wrong = 0;
    cur.startedAt = now();
    setPuzzle(p);
    setL(Array(settings.items).fill(null));
    logPuzzle(p, cur.results.length + 1);
    setP('solve');
  }, [finish, logPuzzle, now, settings.clues, settings.items, settings.puzzles]);

  useEffect(() => {
    if (status !== 'running') return;
    const onKey = (e: KeyboardEvent) => {
      if (e.repeat || e.ctrlKey || e.metaKey || e.altKey) return;
      if ((e.target as HTMLElement | null)?.closest('input, select, textarea')) return;
      const cur = r.current;
      if (e.key === 'Enter') {
        // Let a focused button handle its own Enter.
        if ((e.target as HTMLElement | null)?.closest('button')) return;
        e.preventDefault();
        if (cur.phase === 'solve') onCheck();
        else onNext();
        return;
      }
      if (cur.phase !== 'solve') return;
      if (e.key === 'Backspace') {
        const l = cur.lineup;
        let last = -1;
        l.forEach((x, i) => x != null && (last = i));
        if (last >= 0) {
          e.preventDefault();
          setL(l.map((x, i) => (i === last ? null : x)));
          setSelected(null);
        }
        return;
      }
      const k = Number(e.key);
      if (Number.isInteger(k) && k >= 1 && k <= settings.items) {
        e.preventDefault();
        onTray(k - 1);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [status, onCheck, onNext, onTray, settings.items]);

  useEffect(() => {
    const s = summarize(results);
    setStats([
      { key: 'puzzle', label: 'Puzzle', value: `${Math.min(results.length + (phase === 'solve' || phase === 'hold' ? 1 : 0), settings.puzzles)}/${settings.puzzles}` },
      { key: 'solved', label: 'Solved', value: s.solved },
      { key: 'wrongChecks', label: 'Wrong checks', value: s.wrongChecks + (phase === 'solve' ? r.current.wrong : 0) },
    ]);
  }, [results, phase, broken, settings.puzzles, setStats]);

  return (
    <Board
      puzzle={puzzle}
      phase={phase}
      lineup={lineup}
      selected={selected}
      broken={broken}
      puzzleNo={results.length + (phase === 'solve' || phase === 'hold' ? 1 : 0)}
      puzzles={settings.puzzles}
      summary={phase === 'done' ? summarize(results) : null}
      onSlot={onSlot}
      onTray={onTray}
      onCheck={onCheck}
      onShow={onShow}
      onNext={onNext}
    />
  );
}
