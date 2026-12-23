import { useCallback, useEffect, useRef, useState } from 'react';
import type { GameProps } from '../../core/games/types';
import { Board } from './Board';
import { canStep, createSet, rc, simulate, type Cell, type Puzzle, type SimResult } from './engine';
import type { HarborRouteSettings } from './settings';
import './harborroute.css';

/** One turn of the run animation. */
export const TURN_MS = 380;
const ARROWS: Record<string, [number, number]> = { ArrowLeft: [0, -1], ArrowRight: [0, 1], ArrowUp: [-1, 0], ArrowDown: [1, 0] };

type Mode = 'edit' | 'run' | 'caught' | 'docked';

export function HarborRouteGame({ settings, status, log, setStats, finish }: GameProps<HarborRouteSettings>) {
  const [puzzles] = useState<Puzzle[]>(() => createSet(settings));
  const [index, setIndex] = useState(0);
  const [plan, setPlan] = useState<Cell[]>([]);
  const [viewT, setViewT] = useState(0);
  const [mode, setMode] = useState<Mode>('edit');
  const [runT, setRunT] = useState(0);
  const [result, setResult] = useState<SimResult | null>(null);
  const [totals, setTotals] = useState({ solved: 0, spareMoves: 0, caught: 0 });
  const [finished, setFinished] = useState(false);
  const started = useRef(false);
  const p = puzzles[index];
  const active = status === 'running' && !finished;
  const end = plan.length ? plan[plan.length - 1] : p.start;
  const atDock = end === p.dock;

  useEffect(() => {
    if (status === 'running' && !started.current) {
      started.current = true;
      log('harbor_started', { harbor: 1, size: p.size, patrols: p.patrols.length, budget: p.budget, optimal: p.optimal });
    }
  }, [status, log, p]);

  const setPlanFollow = (next: Cell[]) => {
    setPlan(next);
    setViewT(next.length);
  };

  const onCell = useCallback(
    (c: Cell) => {
      if (!active || mode !== 'edit' || !canStep(p, plan, c)) return;
      setPlanFollow([...plan, c]);
    },
    [active, mode, p, plan],
  );

  const onUndo = useCallback(() => {
    if (!active || mode !== 'edit' || !plan.length) return;
    setPlanFollow(plan.slice(0, -1));
  }, [active, mode, plan]);

  const onClear = useCallback(() => {
    if (!active || mode !== 'edit' || !plan.length) return;
    setPlanFollow([]);
  }, [active, mode, plan]);

  const onGo = useCallback(() => {
    if (!active || mode !== 'edit' || !atDock) return;
    const r = simulate(p, plan);
    setResult(r);
    setRunT(0);
    setViewT(0);
    setMode('run');
    log('run', { harbor: index + 1, moves: plan.length, waits: plan.filter((c, i) => c === (i ? plan[i - 1] : p.start)).length });
  }, [active, mode, atDock, p, plan, index, log]);

  // The run plays one turn at a time and holds still while the game is paused.
  useEffect(() => {
    if (mode !== 'run' || status !== 'running' || !result) return;
    const last = result.kind === 'caught' ? result.turn : result.turns;
    if (runT >= last) {
      if (result.kind === 'caught') {
        setMode('caught');
        setTotals((t) => ({ ...t, caught: t.caught + 1 }));
        log('caught', { harbor: index + 1, turn: result.turn, patrol: result.by + 1, headOn: result.headOn, row: rc(p.size, result.at).r + 1, col: rc(p.size, result.at).c + 1 });
      } else if (result.kind === 'docked') {
        setMode('docked');
        const spare = p.budget - result.turns;
        setTotals((t) => ({ ...t, solved: t.solved + 1, spareMoves: t.spareMoves + spare }));
        log('docked', { harbor: index + 1, moves: result.turns, budget: p.budget, optimal: p.optimal, spare });
      }
      return;
    }
    const id = window.setTimeout(() => {
      setRunT(runT + 1);
      setViewT(runT + 1);
    }, TURN_MS);
    return () => window.clearTimeout(id);
  }, [mode, status, result, runT, p, index, log]);

  const onBack = useCallback(() => {
    if (mode !== 'caught') return;
    setMode('edit');
    setResult(null);
    setViewT(plan.length);
  }, [mode, plan.length]);

  const onNext = useCallback(() => {
    if (!active || mode !== 'docked') return;
    if (index + 1 >= puzzles.length) {
      setFinished(true);
      log('all_docked', { ...totals });
      finish({ result: 'won', stats: { ...totals, harbors: puzzles.length } });
      return;
    }
    const next = puzzles[index + 1];
    setIndex(index + 1);
    setPlanFollow([]);
    setMode('edit');
    setResult(null);
    setRunT(0);
    log('harbor_started', { harbor: index + 2, size: next.size, patrols: next.patrols.length, budget: next.budget, optimal: next.optimal });
  }, [active, mode, index, puzzles, totals, log, finish]);

  useEffect(() => {
    if (status !== 'running') return;
    const onKey = (e: KeyboardEvent) => {
      if (e.ctrlKey || e.metaKey || e.altKey) return;
      if ((e.target as HTMLElement | null)?.closest('input:not([type=range]), select, textarea')) return;
      const a = ARROWS[e.key];
      if (a && mode === 'edit') {
        const { r, c } = rc(p.size, end);
        const rr = r + a[0];
        const cc = c + a[1];
        if (rr >= 0 && cc >= 0 && rr < p.size && cc < p.size) onCell(rr * p.size + cc);
      } else if ((e.key === ' ' || e.key === 'w' || e.key === 'W') && mode === 'edit') onCell(end);
      else if (e.key === 'Backspace' || e.key === 'u' || e.key === 'U') (mode === 'caught' ? onBack() : onUndo());
      else if (e.key === 'Enter' && !e.repeat) {
        if (mode === 'edit') onGo();
        else if (mode === 'caught') onBack();
        else if (mode === 'docked') onNext();
      } else return;
      e.preventDefault();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [status, mode, p, end, onCell, onUndo, onGo, onBack, onNext]);

  useEffect(() => {
    setStats([
      { key: 'docked', label: 'Docked', value: `${totals.solved}/${puzzles.length}` },
      { key: 'spare', label: 'Spare moves', value: totals.spareMoves },
      { key: 'caught', label: 'Caught', value: totals.caught },
    ]);
  }, [totals, puzzles.length, setStats]);

  const full = plan.length >= p.budget && !atDock;
  return (
    <div className="hr-game">
      <div className="hr-top">
        <span className="hr-chip">
          Harbor {index + 1}/{puzzles.length}
        </span>
        <span className={`hr-chip${full ? ' is-full' : ''}`}>
          Moves {plan.length}/{p.budget}
        </span>
      </div>
      <Board puzzle={p} plan={plan} viewT={viewT} boatT={mode === 'edit' ? plan.length : runT} mode={mode} caughtBy={mode === 'caught' && result?.kind === 'caught' ? result.by : null} active={active} onCell={onCell} />
      {mode === 'edit' && (
        <label className="hr-scrub">
          <span>Patrols at turn {viewT}</span>
          <input type="range" min={0} max={Math.max(plan.length, 1)} value={viewT} onChange={(e) => setViewT(Number(e.target.value))} disabled={!active} />
        </label>
      )}
      {mode === 'edit' && (
        <div className="hr-controls">
          <button type="button" className="btn" onClick={() => onCell(end)} disabled={!active || !canStep(p, plan, end)}>
            Wait <kbd>Space</kbd>
          </button>
          <button type="button" className="btn" onClick={onUndo} disabled={!active || !plan.length}>
            ↶ Undo <kbd>⌫</kbd>
          </button>
          <button type="button" className="btn" onClick={onClear} disabled={!active || !plan.length}>
            Clear
          </button>
          <button type="button" className="btn primary" onClick={onGo} disabled={!active || !atDock}>
            Go <kbd>Enter</kbd>
          </button>
        </div>
      )}
      {mode === 'caught' && result?.kind === 'caught' && (
        <div className="hr-banner is-bad">
          <strong>Caught on turn {result.turn}!</strong> {result.headOn ? 'You passed a patrol head-on.' : 'A patrol was on that square.'} Your plan is kept. Change it and go again.
          <button type="button" className="btn" onClick={onBack} autoFocus>
            Back to planning <kbd>Enter</kbd>
          </button>
        </div>
      )}
      {mode === 'docked' && result?.kind === 'docked' && !finished && (
        <div className="hr-banner is-good">
          <strong>Docked!</strong> {result.turns} of {p.budget} moves (fewest possible: {p.optimal}).
          <button type="button" className="btn primary" onClick={onNext} autoFocus>
            {index + 1 < puzzles.length ? 'Next harbor' : 'Finish'} <kbd>Enter</kbd>
          </button>
        </div>
      )}
      {finished && <p className="hr-done">Every harbor crossed! ⛵</p>}
      {mode === 'edit' && (
        <p className="muted small hr-hint">
          Plan every turn: tap a ringed square or use the arrows to sail, Space to wait. Patrols move one square per turn along their dotted routes; the slider shows where they are on any turn. End on the dock, then Go.
        </p>
      )}
    </div>
  );
}
