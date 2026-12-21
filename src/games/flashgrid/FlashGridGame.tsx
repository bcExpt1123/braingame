import { useCallback, useEffect, useRef, useState } from 'react';
import type { GameProps } from '../../core/games/types';
import { usePausableClock } from '../../core/session/usePausableClock';
import { Board, type Phase, type Tap } from './Board';
import { cellsText, createGame, summarize, tap as tapCell, type BoardRecord, type FlashGridState } from './engine';
import { showMsOf, type FlashGridSettings } from './settings';
import './flashgrid.css';

/** "Watch" pause before each pattern. */
const LEAD_MS = 700;
/** Pause after a board before the next one; longer after a mistake so the missed tiles can be seen. */
const FEEDBACK_OK_MS = 800;
const FEEDBACK_WRONG_MS = 1600;
const TICK_MS = 25;

export function FlashGridGame({ settings, status, log, setStats, finish }: GameProps<FlashGridSettings>) {
  const [state, setState] = useState(() => createGame(settings));
  const [phase, setPhase] = useState<Phase>('lead');
  const [tap, setTap] = useState<Tap | null>(null);
  /** The board that just ended, shown with its answer during feedback and at the end. */
  const [shown, setShown] = useState<BoardRecord | null>(null);
  /** null: the pattern stays lit until Ready is pressed. */
  const showMs = showMsOf(settings);
  const stateRef = useRef<FlashGridState>(state);
  const phaseRef = useRef<Phase>('lead');
  const statusRef = useRef(status);
  statusRef.current = status;
  const now = usePausableClock(status);
  const phaseStart = useRef<number | null>(null);
  /** How long the current pattern was studied (unlimited show only). */
  const studyMs = useRef<number | null>(null);
  const feedbackMs = useRef(FEEDBACK_OK_MS);
  /** Set when the last board ends: the game finishes once its answer has been shown. */
  const endAfterFeedback = useRef(false);

  const goTo = useCallback((p: Phase, at: number) => {
    phaseRef.current = p;
    phaseStart.current = at;
    setPhase(p);
  }, []);

  const logBoardStart = useCallback(
    (s: FlashGridState) => {
      // Size only: the session log is on screen, so it must not give the pattern away.
      log('board_started', { board: s.records.length + 1, boards: s.boards, tiles: s.tiles, grid: s.grid });
    },
    [log],
  );

  useEffect(() => {
    if (status === 'running' && phaseStart.current == null) {
      phaseStart.current = now();
      logBoardStart(stateRef.current);
    }
  }, [status, now, logBoardStart]);

  const endGame = useCallback(
    (s: FlashGridState) => {
      const sum = summarize(s.records);
      log('game_over', { boards: sum.boards, perfectBoards: sum.perfectBoards, bestTiles: sum.bestTiles, accuracy: sum.accuracy });
      finish({
        result: 'won',
        stats: {
          boards: sum.boards,
          perfectBoards: sum.perfectBoards,
          bestTiles: sum.bestTiles,
          correctTiles: sum.correctTiles,
          wrongTaps: sum.wrongTaps,
          weightedTiles: sum.weightedTiles,
          accuracy: sum.accuracy,
        },
      });
    },
    [finish, log],
  );

  // Phase loop on the pausable clock: lead-in → pattern shown → (input) → feedback → lead-in …
  useEffect(() => {
    if (status !== 'running') return;
    const tick = () => {
      if (phaseStart.current == null) return;
      const elapsed = now() - phaseStart.current;
      switch (phaseRef.current) {
        case 'lead':
          if (elapsed >= LEAD_MS) goTo('show', phaseStart.current + LEAD_MS);
          break;
        case 'show':
          if (showMs != null && elapsed >= showMs) goTo('input', phaseStart.current + showMs);
          break;
        case 'feedback':
          if (elapsed < feedbackMs.current) break;
          if (endAfterFeedback.current) {
            endAfterFeedback.current = false;
            goTo('done', phaseStart.current + feedbackMs.current);
            endGame(stateRef.current);
          } else {
            setShown(null);
            setTap(null);
            goTo('lead', phaseStart.current + feedbackMs.current);
            logBoardStart(stateRef.current);
          }
          break;
        default:
          break;
      }
    };
    tick();
    const id = window.setInterval(tick, TICK_MS);
    return () => window.clearInterval(id);
  }, [status, now, showMs, goTo, logBoardStart, endGame]);

  useEffect(() => {
    const sum = summarize(state.records);
    // While a finished board is shown, its number and size are what's on screen.
    setStats([
      { key: 'board', label: 'Board', value: `${shown ? shown.board : Math.min(state.records.length + 1, state.boards)}/${state.boards}` },
      { key: 'tiles', label: 'Tiles', value: shown ? shown.tiles : state.tiles },
      { key: 'perfect', label: 'Perfect', value: sum.perfectBoards },
      { key: 'best', label: 'Best', value: sum.bestTiles },
    ]);
  }, [state, shown, setStats]);

  const onReady = useCallback(() => {
    if (showMs != null || statusRef.current !== 'running' || phaseRef.current !== 'show' || phaseStart.current == null) return;
    const t = now();
    studyMs.current = Math.round(t - phaseStart.current);
    goTo('input', t);
  }, [goTo, now, showMs]);

  const onPick = useCallback(
    (cell: number) => {
      if (statusRef.current !== 'running' || phaseRef.current !== 'input' || phaseStart.current == null) return;
      const prev = stateRef.current;
      const t = now();
      const r = tapCell(prev, cell, t - phaseStart.current);
      if (r.outcome === 'ignored') return;
      stateRef.current = r.state;
      setState(r.state);
      setTap({ cell, kind: r.outcome === 'hit' ? 'ok' : 'bad', key: performance.now() });
      if (!r.record) return;

      const rec = r.record;
      const missed = rec.pattern.filter((c) => !rec.found.includes(c));
      log('board_done', {
        board: rec.board,
        tiles: rec.tiles,
        grid: rec.grid,
        found: rec.found.length,
        perfect: rec.perfect,
        pattern: cellsText(rec.grid, rec.pattern),
        wrongCells: cellsText(rec.grid, rec.wrong),
        missedCells: cellsText(rec.grid, missed),
        ...(studyMs.current != null && { studyMs: studyMs.current }),
        timeMs: rec.timeMs,
      });
      setShown(rec);
      endAfterFeedback.current = r.state.over;
      feedbackMs.current = rec.perfect ? FEEDBACK_OK_MS : FEEDBACK_WRONG_MS;
      goTo('feedback', t);
    },
    [goTo, log, now],
  );

  return (
    <Board
      state={state}
      shown={shown}
      started={status !== 'idle'}
      won={status === 'finished'}
      phase={phase}
      tap={tap}
      onPick={onPick}
      labels={settings.labels}
      unlimited={showMs == null}
      onReady={onReady}
    />
  );
}
