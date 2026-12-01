import { useCallback, useEffect, useRef, useState } from 'react';
import type { GameProps } from '../../core/games/types';
import { usePausableClock } from '../../core/session/usePausableClock';
import { Board, type Flash } from './Board';
import { createGame, currentRound, diffText, pick, summarize } from './engine';
import type { OddOneSettings } from './settings';
import './oddone.css';

export function OddOneGame({ settings, status, log, setStats, finish }: GameProps<OddOneSettings>) {
  const [state, setState] = useState(() => createGame(settings));
  const [flash, setFlash] = useState<Flash | null>(null);
  const stateRef = useRef(state);
  const statusRef = useRef(status);
  statusRef.current = status;
  const now = usePausableClock(status);
  /** When the current grid appeared (pausable clock). */
  const shownAt = useRef<number | null>(null);

  const logRound = useCallback(
    (s: typeof state) => {
      const r = currentRound(s);
      if (!r) return;
      // The odd tile's position is left out: the log is on screen while you search.
      log('round_shown', { round: r.step + 1, kind: r.kind, diff: r.diff });
    },
    [log],
  );

  useEffect(() => {
    if (status === 'running' && shownAt.current == null) {
      shownAt.current = now();
      logRound(stateRef.current);
    }
  }, [status, now, logRound]);

  useEffect(() => {
    const s = summarize(state.results);
    setStats([
      { key: 'round', label: 'Round', value: `${Math.min(state.results.length + 1, state.rounds.length)}/${state.rounds.length}` },
      { key: 'found', label: 'Found', value: s.found },
      { key: 'wrongTaps', label: 'Wrong taps', value: s.wrongTaps + state.wrongTaps },
      { key: 'medianRtMs', label: 'Median', value: s.found ? `${(s.medianRtMs / 1000).toFixed(2)} s` : '—' },
    ]);
  }, [state, setStats]);

  const onPick = useCallback(
    (index: number) => {
      if (statusRef.current !== 'running' || shownAt.current == null) return;
      const t = now();
      const prev = stateRef.current;
      const round = currentRound(prev);
      const r = pick(prev, index, t - shownAt.current);
      if (r.outcome === 'ignored' || !round) return;
      stateRef.current = r.state;
      setState(r.state);
      const row = Math.floor(index / settings.grid) + 1;
      const col = (index % settings.grid) + 1;
      if (r.outcome === 'wrong') {
        setFlash({ kind: 'miss', index, key: performance.now() });
        log('wrong', { round: round.step + 1, row, col });
        return;
      }
      setFlash({ kind: 'hit', index, key: performance.now() });
      log('found', { round: round.step + 1, kind: round.kind, diff: round.diff, row, col, rtMs: r.result!.rtMs, wrongTaps: r.result!.wrongTaps });
      shownAt.current = t;
      if (r.outcome === 'done') {
        const s = summarize(r.state.results);
        finish({
          result: 'won',
          stats: {
            found: s.found,
            firstTry: s.firstTry,
            wrongTaps: s.wrongTaps,
            medianRtMs: s.medianRtMs,
            stepSum: s.stepSum,
            finestColor: s.finest.color != null ? diffText('color', s.finest.color) : '—',
            finestAngle: s.finest.angle != null ? diffText('angle', s.finest.angle) : '—',
            finestSize: s.finest.size != null ? diffText('size', s.finest.size) : '—',
          },
        });
        return;
      }
      logRound(r.state);
    },
    [finish, log, logRound, now, settings.grid],
  );

  return <Board state={state} grid={settings.grid} started={status !== 'idle'} won={status === 'finished'} flash={flash} onPick={onPick} />;
}
