import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import type { GameProps } from '../../core/games/types';
import { Board } from './Board';
import { bits, createSet, fuelLeft, isSolved, isStuck, move, neighbourToward, startDrive, undo, type Drive, type Puzzle } from './engine';
import type { PickupRouteSettings } from './settings';
import './pickuproute.css';

const ARROWS: Record<string, [number, number]> = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] };

export function PickupRouteGame({ settings, status, log, setStats, finish }: GameProps<PickupRouteSettings>) {
  const [puzzles] = useState<Puzzle[]>(() => createSet(settings));
  const [index, setIndex] = useState(0);
  const [drive, setDrive] = useState<Drive>(() => startDrive(puzzles[0]));
  const [totals, setTotals] = useState({ solved: 0, fuelLeft: 0, resets: 0 });
  const [finished, setFinished] = useState(false);
  const started = useRef(false);
  const p = puzzles[Math.min(index, puzzles.length - 1)];
  const active = status === 'running' && !finished;

  useEffect(() => {
    if (status === 'running' && !started.current) {
      started.current = true;
      log('map_started', { map: 1, items: p.items.length, capacity: p.capacity, budget: p.budget, optimal: p.optimal });
    }
  }, [status, log, p]);

  const onMove = useCallback(
    (to: number) => {
      if (!active) return;
      const r = move(p, drive, to);
      if (!r) return;
      setDrive(r.drive);
      if (r.loaded.length) log('loaded', { map: index + 1, crates: r.loaded.map((i) => i + 1), fuelLeft: fuelLeft(p, r.drive) });
      if (r.unloaded.length) log('unloaded', { map: index + 1, crates: r.unloaded.map((i) => i + 1), fuelLeft: fuelLeft(p, r.drive) });
      if (isSolved(p, r.drive)) {
        const left = fuelLeft(p, r.drive);
        log('map_cleared', { map: index + 1, used: r.drive.fuelUsed, budget: p.budget, optimal: p.optimal, fuelLeft: left });
        setTotals((t) => ({ ...t, solved: t.solved + 1, fuelLeft: t.fuelLeft + left }));
      } else if (isStuck(p, r.drive)) log('out_of_fuel', { map: index + 1, home: bits(r.drive.delivered), items: p.items.length });
    },
    [active, p, drive, index, log],
  );

  const onUndo = useCallback(() => {
    if (!active || isSolved(p, drive)) return;
    const d = undo(drive);
    if (d) setDrive(d);
  }, [active, p, drive]);

  const onRestart = useCallback(() => {
    if (!active || isSolved(p, drive) || drive.history.length === 0) return;
    setDrive(startDrive(p));
    setTotals((t) => ({ ...t, resets: t.resets + 1 }));
    log('map_restarted', { map: index + 1, fuelUsed: drive.fuelUsed });
  }, [active, p, drive, index, log]);

  const onNext = useCallback(() => {
    if (!active || !isSolved(p, drive)) return;
    if (index + 1 >= puzzles.length) {
      setFinished(true);
      const t = totals;
      log('all_cleared', { ...t });
      finish({ result: 'won', stats: { ...t, maps: puzzles.length } });
      return;
    }
    const next = puzzles[index + 1];
    setIndex(index + 1);
    setDrive(startDrive(next));
    log('map_started', { map: index + 2, items: next.items.length, capacity: next.capacity, budget: next.budget, optimal: next.optimal });
  }, [active, p, drive, index, puzzles, totals, log, finish]);

  useEffect(() => {
    if (status !== 'running') return;
    const onKey = (e: KeyboardEvent) => {
      if (e.ctrlKey || e.metaKey || e.altKey) return;
      if ((e.target as HTMLElement | null)?.closest('input, select, textarea')) return;
      const arrow = ARROWS[e.key];
      if (arrow) {
        e.preventDefault();
        const to = neighbourToward(p, drive.pos, arrow[0], arrow[1]);
        if (to !== null) onMove(to);
      } else if (e.key === 'u' || e.key === 'U' || e.key === 'Backspace') {
        e.preventDefault();
        onUndo();
      } else if ((e.key === 'r' || e.key === 'R') && !e.repeat) {
        e.preventDefault();
        onRestart();
      } else if (e.key === 'Enter' && isSolved(p, drive) && !e.repeat) {
        e.preventDefault();
        onNext();
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [status, p, drive, onMove, onUndo, onRestart, onNext]);

  useEffect(() => {
    setStats([
      { key: 'maps', label: 'Maps', value: `${totals.solved}/${puzzles.length}` },
      { key: 'fuel', label: 'Fuel saved', value: totals.fuelLeft },
      { key: 'resets', label: 'Restarts', value: totals.resets },
    ]);
  }, [totals, puzzles.length, setStats]);

  const trail = useMemo(() => [...drive.history.map((h) => h.pos), drive.pos], [drive]);
  return (
    <Board puzzle={p} drive={drive} index={index} total={puzzles.length} trail={trail} finished={finished} active={active} onMove={onMove} onUndo={onUndo} onRestart={onRestart} onNext={onNext} />
  );
}
