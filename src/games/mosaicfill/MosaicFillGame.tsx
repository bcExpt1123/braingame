import { useCallback, useEffect, useRef, useState } from 'react';
import type { GameProps } from '../../core/games/types';
import { usePausableClock } from '../../core/session/usePausableClock';
import { Board } from './Board';
import { clampAt, createSet, isSolved, startPlacements, turn, type Cell, type Placement, type Puzzle } from './engine';
import { parSec, speedBonus } from './score';
import type { MosaicFillSettings } from './settings';
import './mosaicfill.css';

const ARROWS: Record<string, [number, number]> = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] };

export function MosaicFillGame({ settings, status, log, setStats, finish }: GameProps<MosaicFillSettings>) {
  const [puzzles] = useState<Puzzle[]>(() => createSet(settings));
  const [index, setIndex] = useState(0);
  const [placements, setPlacements] = useState<Placement[]>(() => startPlacements(puzzles[0]));
  const [selected, setSelected] = useState<number | null>(null);
  const [totals, setTotals] = useState({ solved: 0, speedPoints: 0, moves: 0 });
  const [lastTime, setLastTime] = useState<number | null>(null);
  const [finished, setFinished] = useState(false);
  const clock = usePausableClock(status);
  const r = useRef({ started: false, puzzleStart: 0, moves: 0 });
  const p = puzzles[index];
  const solved = isSolved(p, placements);
  const active = status === 'running' && !finished;
  const canRotate = settings.turning !== 'none';
  const canFlip = settings.turning === 'flip';

  useEffect(() => {
    if (status === 'running' && !r.current.started) {
      r.current.started = true;
      r.current.puzzleStart = clock();
      log('puzzle_started', { puzzle: 1, pieces: p.pieces.length, cells: p.outline.length, par: parSec(p.pieces.length) });
    }
  }, [status, clock, log, p]);

  const commit = useCallback(
    (next: Placement[], what: string, data: Record<string, unknown>) => {
      if (!active || solved) return;
      setPlacements(next);
      r.current.moves++;
      log(what, data);
      if (isSolved(p, next)) {
        const sec = Math.round((clock() - r.current.puzzleStart) / 100) / 10;
        const bonus = speedBonus(p.pieces.length, sec);
        setLastTime(sec);
        setTotals((t) => ({ solved: t.solved + 1, speedPoints: t.speedPoints + bonus, moves: t.moves + r.current.moves }));
        log('puzzle_solved', { puzzle: index + 1, sec, par: parSec(p.pieces.length), bonus, moves: r.current.moves });
        setSelected(null);
      }
    },
    [active, solved, p, clock, log, index],
  );

  const onPlace = useCallback(
    (id: number, cells: Cell[], at: Cell | null) => {
      const next = placements.map((pl) => (pl.id === id ? { ...pl, cells, at } : pl));
      commit(next, at ? 'placed' : 'to_tray', at ? { piece: id + 1, x: at[0] + 1, y: at[1] + 1 } : { piece: id + 1 });
    },
    [placements, commit],
  );

  const onTurn = useCallback(
    (how: 'rotate' | 'flip') => {
      if (selected === null || (how === 'rotate' ? !canRotate : !canFlip)) return;
      const next = placements.map((pl) => (pl.id === selected ? turn(p, pl, how) : pl));
      commit(next, how === 'rotate' ? 'rotated' : 'flipped', { piece: selected + 1 });
    },
    [selected, canRotate, canFlip, placements, p, commit],
  );

  const onTray = useCallback(() => {
    if (selected === null) return;
    onPlace(selected, placements.find((pl) => pl.id === selected)!.cells, null);
  }, [selected, placements, onPlace]);

  const onNext = useCallback(() => {
    if (!active || !solved) return;
    if (index + 1 >= puzzles.length) {
      setFinished(true);
      log('all_solved', { solved: totals.solved, speedPoints: totals.speedPoints });
      finish({ result: 'won', stats: { solved: totals.solved, speedPoints: totals.speedPoints, moves: totals.moves, puzzles: puzzles.length } });
      return;
    }
    const next = puzzles[index + 1];
    setIndex(index + 1);
    setPlacements(startPlacements(next));
    setSelected(null);
    setLastTime(null);
    r.current.puzzleStart = clock();
    r.current.moves = 0;
    log('puzzle_started', { puzzle: index + 2, pieces: next.pieces.length, cells: next.outline.length, par: parSec(next.pieces.length) });
  }, [active, solved, index, puzzles, totals, clock, log, finish]);

  useEffect(() => {
    if (status !== 'running') return;
    const onKey = (e: KeyboardEvent) => {
      if (e.ctrlKey || e.metaKey || e.altKey) return;
      if ((e.target as HTMLElement | null)?.closest('input, select, textarea')) return;
      const k = e.key;
      if (/^[1-8]$/.test(k) && Number(k) <= p.pieces.length) {
        setSelected(Number(k) - 1);
      } else if ((k === 'r' || k === 'R') && !e.repeat) onTurn('rotate');
      else if ((k === 'f' || k === 'F') && !e.repeat) onTurn('flip');
      else if (k === 'Backspace' || k === 'Delete') onTray();
      else if (k === 'Enter' && solved && !e.repeat) onNext();
      else if (ARROWS[k] && selected !== null) {
        const pl = placements.find((x) => x.id === selected)!;
        const [dx, dy] = ARROWS[k];
        const at = pl.at ? clampAt(p, pl.cells, [pl.at[0] + dx, pl.at[1] + dy]) : clampAt(p, pl.cells, [0, 0]);
        if (!pl.at || at[0] !== pl.at[0] || at[1] !== pl.at[1]) onPlace(selected, pl.cells, at);
      } else return;
      e.preventDefault();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [status, p, selected, placements, solved, onTurn, onTray, onNext, onPlace]);

  useEffect(() => {
    setStats([
      { key: 'solved', label: 'Solved', value: `${totals.solved}/${puzzles.length}` },
      { key: 'speed', label: 'Speed bonus', value: totals.speedPoints },
    ]);
  }, [totals, puzzles.length, setStats]);

  return (
    <div className="mf-game">
      <div className="mf-top">
        <span className="mf-chip">
          Puzzle {index + 1}/{puzzles.length}
        </span>
        <span className="mf-chip">Par {parSec(p.pieces.length)} s</span>
      </div>
      <Board
        puzzle={p}
        placements={placements}
        selected={selected}
        active={active}
        solved={solved}
        canRotate={canRotate}
        canFlip={canFlip}
        onPlace={onPlace}
        onSelect={setSelected}
        onTurn={onTurn}
        onTray={onTray}
      />
      {solved && !finished && (
        <div className="mf-banner">
          <strong>Filled!</strong> {lastTime !== null && `${lastTime} s (par ${parSec(p.pieces.length)} s, +${speedBonus(p.pieces.length, lastTime)} speed)`}
          <button type="button" className="btn primary" onClick={onNext} autoFocus>
            {index + 1 < puzzles.length ? 'Next puzzle' : 'Finish'} <kbd>Enter</kbd>
          </button>
        </div>
      )}
      {finished && <p className="mf-done">All outlines filled! 🧩</p>}
      {!solved && (
        <p className="muted small mf-hint">
          Drag pieces into the outline{canRotate ? `; tap one to pick it, then ${canFlip ? 'rotate or flip' : 'rotate'} it (R${canFlip ? ' / F' : ''}, also while dragging)` : ''}. Keys: 1–{p.pieces.length} pick a piece, arrows move it.
        </p>
      )}
    </div>
  );
}
