import { useCallback, useEffect, useRef, useState } from 'react';
import type { GameProps } from '../../core/games/types';
import { Board } from './Board';
import { createRound, pickItem, summarize, type RoundResult, type RoundState } from './engine';
import { ITEMS } from './items';
import { pickPoints } from './score';
import type { UniquePicksSettings } from './settings';
import './uniquepicks.css';

/** How long the end of a round stays on screen before the next one. */
const ROUND_END_MS = 2200;

export function UniquePicksGame({ settings, status, log, setStats, finish }: GameProps<UniquePicksSettings>) {
  const [state, setStateRaw] = useState<RoundState>(() => createRound(settings));
  /** The latest state, updated at once, so two quick taps never act on the same old tray. */
  const stateRef = useRef(state);
  const setState = useCallback((s: RoundState) => {
    stateRef.current = s;
    setStateRaw(s);
  }, []);
  const [roundNo, setRoundNo] = useState(1);
  const [added, setAdded] = useState<number | null>(null);
  const [results, setResults] = useState<RoundResult[]>([]);
  const [done, setDone] = useState(false);
  const points = useRef(0);
  const totalPoints = useRef(0);
  const started = useRef(false);

  useEffect(() => {
    if (status === 'running' && !started.current) {
      started.current = true;
      log('round_started', { round: 1, tray: state.tray.length });
    }
  }, [status, log, state.tray.length]);

  const onPick = useCallback(
    (id: number) => {
      const cur = stateRef.current;
      if (status !== 'running' || cur.end) return;
      const r = pickItem(cur, settings, id);
      if (r.state === cur) return;
      setState(r.state);
      setAdded(r.added);
      if (r.unique) {
        const pts = pickPoints(r.traySize);
        points.current += pts;
        log('pick', { n: r.state.picked.length, item: ITEMS[id].label, tray: r.traySize, points: pts, added: r.added != null ? ITEMS[r.added].label : undefined });
      }
      if (r.state.end) {
        const cleared = r.state.end.kind === 'cleared';
        const res: RoundResult = { round: roundNo, picks: r.state.picked.length, cleared, tray: r.state.tray.length, points: points.current };
        totalPoints.current += points.current;
        points.current = 0;
        setResults((rs) => [...rs, res]);
        if (cleared) log('round_cleared', { round: roundNo, picks: res.picks });
        else log('repeat', { round: roundNo, item: ITEMS[id].label, firstAt: r.state.picked.indexOf(id) + 1, picks: res.picks });
      }
    },
    [status, settings, log, roundNo, setState],
  );

  // After a round ends: the next round, or the end of the game. Waits while paused.
  useEffect(() => {
    if (status !== 'running' || !state.end || done) return;
    const t = window.setTimeout(() => {
      if (roundNo >= settings.rounds) {
        const s = summarize(results);
        setDone(true);
        log('game_over', { picks: s.picks, cleared: s.cleared, bestRound: s.bestRound });
        finish({ result: 'won', stats: { picks: s.picks, pickPoints: totalPoints.current, cleared: s.cleared, bestRound: s.bestRound, meanPicks: s.meanPicks } });
      } else {
        const next = createRound(settings);
        setState(next);
        setAdded(null);
        setRoundNo(roundNo + 1);
        log('round_started', { round: roundNo + 1, tray: next.tray.length });
      }
    }, ROUND_END_MS);
    return () => window.clearTimeout(t);
  }, [status, state.end, done, roundNo, settings, results, finish, log, setState]);

  useEffect(() => {
    const s = summarize(results);
    setStats([
      { key: 'round', label: 'Round', value: `${Math.min(roundNo, settings.rounds)} / ${settings.rounds}` },
      { key: 'picks', label: 'This round', value: state.picked.length },
      { key: 'total', label: 'Total', value: s.picks + (state.end ? 0 : state.picked.length) },
    ]);
  }, [results, roundNo, state, setStats, settings.rounds]);

  return (
    <Board
      settings={settings}
      state={state}
      roundNo={roundNo}
      playing={status === 'running' && !done}
      added={added}
      results={results}
      summary={done ? summarize(results) : null}
      onPick={onPick}
    />
  );
}
