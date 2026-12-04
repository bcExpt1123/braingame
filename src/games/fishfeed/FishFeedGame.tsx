import { useCallback, useEffect, useRef, useState } from 'react';
import type { GameProps } from '../../core/games/types';
import { usePausableClock } from '../../core/session/usePausableClock';
import { Board, type Phase, type Puff } from './Board';
import { createGame, fedCount, feed, spawnFish, speedFactor, summarize, swim, type Fish, type FishFeedState, type RoundRecord } from './engine';
import { speedOf, type FishFeedSettings } from './settings';
import './fishfeed.css';

/** Fish swim in for this long before they can be fed. */
const INTRO_MS = 700;
/** The round result stays up this long before the next pond. */
const CLEARED_MS = 1400;
/** A longer gap between frames (a stall) is not swum through at once. */
const MAX_FRAME_SEC = 0.1;
/** Puffs kept on screen; older ones have faded by then. */
const MAX_PUFFS = 6;

export function FishFeedGame({ settings, status, log, setStats, finish }: GameProps<FishFeedSettings>) {
  const [state, setState] = useState(() => createGame(settings));
  const [fish, setFish] = useState<Fish[]>(() => spawnFish(settings.startFish));
  const [phase, setPhase] = useState<Phase>('intro');
  const [puffs, setPuffs] = useState<Puff[]>([]);
  const stateRef = useRef<FishFeedState>(state);
  const fishRef = useRef(fish);
  const phaseRef = useRef<Phase>('intro');
  const statusRef = useRef(status);
  statusRef.current = status;
  const now = usePausableClock(status);
  const phaseStart = useRef<number | null>(null);
  /** When the current round's feeding began, for the round time. */
  const roundStart = useRef(0);
  const lastFrame = useRef(0);
  const over = useRef(false);
  /** The round just cleared, shown until the next round starts (read in the frame loop too). */
  const lastRef = useRef<RoundRecord | null>(null);
  const basePerSec = speedOf(settings.speed).perSec;

  const goTo = useCallback((p: Phase, at: number) => {
    phaseRef.current = p;
    phaseStart.current = at;
    setPhase(p);
  }, []);

  const startRound = useCallback(
    (s: FishFeedState, at: number) => {
      fishRef.current = spawnFish(s.fishCount);
      setFish(fishRef.current);
      setPuffs([]);
      log('round_started', { round: s.records.length + 1, rounds: s.totalRounds, fish: s.fishCount, speedUps: s.speedUps });
      goTo('intro', at);
    },
    [goTo, log],
  );

  // Before Start the pond is a preview: fill it again when the starting fish change.
  const idle = status === 'idle';
  useEffect(() => {
    if (!idle) return;
    const s = createGame(settings);
    stateRef.current = s;
    setState(s);
    fishRef.current = spawnFish(s.fishCount);
    setFish(fishRef.current);
    // Only the fish count changes what the preview shows.
  }, [idle, settings.startFish, settings.rounds, settings.adaptive]);

  useEffect(() => {
    if (status === 'running' && phaseStart.current == null) {
      const t = now();
      lastFrame.current = t;
      startRound(stateRef.current, t);
    }
  }, [status, now, startRound]);

  const end = useCallback(() => {
    if (over.current) return;
    over.current = true;
    const s = stateRef.current;
    const sum = summarize(s.records);
    log('game_over', { rounds: sum.rounds, cleanRounds: sum.cleanRounds, maxFish: sum.maxFish });
    finish({
      result: 'won',
      stats: {
        rounds: sum.rounds,
        fishFed: sum.fishFed,
        doubleFeeds: sum.doubleFeeds,
        cleanRounds: sum.cleanRounds,
        maxFish: sum.maxFish,
        fishSquares: sum.fishSquares,
        secPerRound: sum.rounds ? Math.round(s.records.reduce((t, r) => t + r.timeMs, 0) / sum.rounds / 100) / 10 : '—',
      },
    });
  }, [finish, log]);

  // Every frame, on the pausable clock: fish swim; intro → feed → cleared → next round.
  useEffect(() => {
    if (status !== 'running') return;
    let frame = 0;
    lastFrame.current = now();
    const loop = () => {
      if (over.current) return;
      if (phaseStart.current != null) {
        const t = now();
        const dt = Math.min(MAX_FRAME_SEC, Math.max(0, t - lastFrame.current) / 1000);
        lastFrame.current = t;
        const s = stateRef.current;
        const p = phaseRef.current;
        if (dt > 0 && p !== 'done') {
          // In the cleared phase the round just played keeps swimming (state already holds the next round's level).
          const ups = p === 'cleared' && lastRef.current ? lastRef.current.speedUps : s.speedUps;
          fishRef.current = swim(fishRef.current, dt, basePerSec * speedFactor(ups));
          setFish(fishRef.current);
        }
        const elapsed = t - phaseStart.current;
        if (p === 'intro' && elapsed >= INTRO_MS) {
          roundStart.current = phaseStart.current + INTRO_MS;
          goTo('feed', roundStart.current);
        } else if (p === 'cleared' && elapsed >= CLEARED_MS) {
          if (s.over) {
            goTo('done', t);
            end();
            return;
          }
          lastRef.current = null;
          startRound(s, t);
        }
      }
      frame = requestAnimationFrame(loop);
    };
    frame = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(frame);
  }, [status, now, goTo, basePerSec, end, startRound]);

  const shownRound = Math.min(state.records.length + (phase === 'cleared' || phase === 'done' ? 0 : 1), state.totalRounds);
  const shown = phase === 'cleared' || phase === 'done' ? lastRef.current : null;
  useEffect(() => {
    const sum = summarize(state.records);
    setStats([
      { key: 'round', label: 'Round', value: `${Math.max(1, shownRound)}/${state.totalRounds}` },
      { key: 'fish', label: 'Fish', value: shown ? shown.fish : state.fishCount },
      { key: 'fed', label: 'Fed', value: shown ? `${shown.fish}/${shown.fish}` : `${fedCount(state)}/${state.fishCount}` },
      { key: 'doubleFeeds', label: 'Double feeds', value: sum.doubleFeeds + (shown ? 0 : state.doubleFeeds) },
    ]);
  }, [state, setStats, shownRound, shown]);

  const onFeed = useCallback(
    (id: number, x: number, y: number) => {
      if (statusRef.current !== 'running' || phaseRef.current !== 'feed') return;
      const t = now();
      const prev = stateRef.current;
      const r = feed(prev, id, t - roundStart.current);
      if (r.outcome === 'ignored') return;
      stateRef.current = r.state;
      setState(r.state);
      const double = r.outcome === 'double';
      setPuffs((ps) => [...ps.slice(-(MAX_PUFFS - 1)), { x, y, kind: double ? 'bad' : 'ok', key: performance.now() }]);
      const fed = r.record ? r.record.fish : fedCount(r.state);
      // Counts only: the session log is on screen, so it must not say which fish have eaten.
      if (double) {
        log('double_feed', { round: prev.records.length + 1, fed, of: prev.fishCount });
        return;
      }
      log('fed', { round: prev.records.length + 1, fed, of: prev.fishCount });
      if (!r.record) return;
      lastRef.current = r.record;
      log('round_cleared', { round: r.state.records.length, fish: r.record.fish, doubleFeeds: r.record.doubleFeeds, timeMs: r.record.timeMs });
      goTo('cleared', t);
    },
    [goTo, log, now],
  );

  return (
    <Board
      fish={fish}
      phase={phase}
      puffs={puffs}
      state={state}
      last={shown}
      round={Math.max(1, shownRound)}
      started={status !== 'idle'}
      won={status === 'finished'}
      onFeed={onFeed}
    />
  );
}
