import { useCallback, useEffect, useRef, useState } from 'react';
import type { GameProps } from '../../core/games/types';
import { usePausableClock } from '../../core/session/usePausableClock';
import { Board, type Flash, type Intro } from './Board';
import { blockErrors, createGame, currentTrial, endTrial, isDone, itemLabel, press, summarize, trialIndex, type NBackState } from './engine';
import { paceOf, SHOW_MS, type NBackSettings } from './settings';
import './nback.css';

/** Pause before each block that shows its N. */
const INTRO_MS = 2000;
/** How often the loop checks the clock. */
const TICK_MS = 25;

type Phase = 'intro' | 'trial';

export function NBackGame({ settings, status, log, setStats, finish }: GameProps<NBackSettings>) {
  const [state, setState] = useState(() => createGame(settings));
  const [phase, setPhase] = useState<Phase>('intro');
  const [intro, setIntro] = useState<Intro>({ block: 1, n: settings.startN, change: null });
  const [visible, setVisible] = useState(false);
  const [flash, setFlash] = useState<Flash | null>(null);
  const intervalMs = paceOf(settings.pace).intervalMs;
  const stateRef = useRef<NBackState>(state);
  const phaseRef = useRef<Phase>('intro');
  const visibleRef = useRef(false);
  const statusRef = useRef(status);
  statusRef.current = status;
  const now = usePausableClock(status);
  /** When the current phase (intro or trial) began, on the pausable clock. */
  const phaseStart = useRef<number | null>(null);
  const over = useRef(false);

  const commit = useCallback((next: NBackState) => {
    stateRef.current = next;
    setState(next);
  }, []);

  const showItem = (on: boolean) => {
    if (visibleRef.current === on) return;
    visibleRef.current = on;
    setVisible(on);
  };

  const logBlockStart = useCallback(
    (s: NBackState) => {
      // Counts only: the session log is on screen during play, so it must not give the matches away.
      log('block_started', { block: s.blocks.length + 1, n: s.n, items: s.trials.length, targets: s.trials.filter((t) => t.target).length });
    },
    [log],
  );

  useEffect(() => {
    if (status === 'running' && phaseStart.current == null) {
      phaseStart.current = now();
      logBlockStart(stateRef.current);
    }
  }, [status, now, logBlockStart]);

  const closeTrial = useCallback(() => {
    const prev = stateRef.current;
    const r = endTrial(prev);
    if (!r.trial || !r.record) return;
    commit(r.state);
    log('trial', {
      block: prev.blocks.length + 1,
      trial: trialIndex(prev) + 1,
      n: prev.n,
      item: itemLabel(settings.stimulus, r.trial.item),
      target: r.trial.target,
      result: r.record.result,
      rtMs: r.record.rtMs,
    });
    if (r.record.result === 'miss') setFlash({ kind: 'miss', key: performance.now() });
    if (!r.blockEnd) return;

    const b = r.blockEnd;
    log('block_done', {
      block: r.state.blocks.length,
      n: b.result.n,
      hits: b.result.hits,
      misses: b.result.misses,
      falseAlarms: b.result.falseAlarms,
      nextN: b.nextN,
      change: b.change,
      last: r.state.blocks.length >= r.state.totalBlocks,
    });
    if (r.state.blocks.length >= r.state.totalBlocks) {
      over.current = true;
      showItem(false);
      const s = summarize(r.state.blocks);
      finish({
        result: 'won',
        stats: {
          blocks: s.blocks,
          hits: s.hits,
          misses: s.misses,
          falseAlarms: s.falseAlarms,
          correctRejections: s.correctRejections,
          accuracy: s.accuracy,
          meanRtMs: s.hits ? s.meanRtMs : '—',
          startN: settings.startN,
          maxN: s.maxN,
          meanN: s.meanN,
          hitLevels: s.hitLevels,
          falseAlarmLevels: s.falseAlarmLevels,
        },
      });
      return;
    }
    phaseRef.current = 'intro';
    setPhase('intro');
    setIntro({ block: r.state.blocks.length + 1, n: b.nextN, change: r.state.adaptive ? b.change : null, errors: blockErrors(b.result) });
    showItem(false);
    phaseStart.current = now();
    logBlockStart(r.state);
  }, [commit, finish, log, logBlockStart, now, settings.startN, settings.stimulus]);

  // The trial loop. It reads the pausable clock, so pausing freezes it mid-item.
  useEffect(() => {
    if (status !== 'running') return;
    const tick = () => {
      if (over.current || phaseStart.current == null) return;
      const elapsed = now() - phaseStart.current;
      if (phaseRef.current === 'intro') {
        if (elapsed < INTRO_MS) return;
        phaseRef.current = 'trial';
        setPhase('trial');
        phaseStart.current += INTRO_MS;
        showItem(true);
        return;
      }
      if (elapsed >= intervalMs) {
        // Step by whole intervals so timing doesn't drift with the tick rate.
        phaseStart.current += intervalMs;
        closeTrial();
        if (phaseRef.current === 'trial' && !over.current) showItem(true);
        return;
      }
      showItem(elapsed < SHOW_MS);
    };
    tick();
    const id = window.setInterval(tick, TICK_MS);
    return () => window.clearInterval(id);
  }, [status, now, intervalMs, closeTrial]);

  useEffect(() => {
    const s = summarize(state.blocks);
    // Records of the block in progress; after the last block they are already counted in `blocks`.
    const live = isDone(state) ? [] : state.records;
    const blockNo = Math.min(state.blocks.length + 1, state.totalBlocks);
    setStats([
      { key: 'block', label: 'Block', value: `${blockNo}/${state.totalBlocks}` },
      { key: 'level', label: 'Level', value: `${state.n}-back` },
      { key: 'hits', label: 'Hits', value: s.hits + live.filter((r) => r.result === 'hit').length },
      {
        key: 'errors',
        label: 'Errors',
        value: s.misses + s.falseAlarms + live.filter((r) => r.result === 'miss' || r.result === 'false_alarm').length,
      },
    ]);
  }, [state, setStats]);

  const onMatch = useCallback(() => {
    if (statusRef.current !== 'running' || over.current || phaseRef.current !== 'trial' || phaseStart.current == null) return;
    const r = press(stateRef.current, now() - phaseStart.current);
    if (r.outcome === 'ignored') return;
    commit(r.state);
    setFlash({ kind: r.outcome === 'hit' ? 'hit' : 'false_alarm', key: performance.now() });
  }, [commit, now]);

  // Space, M or J press Match.
  useEffect(() => {
    if (status !== 'running') return;
    const onKey = (e: KeyboardEvent) => {
      if (e.repeat || e.ctrlKey || e.metaKey || e.altKey) return;
      const target = e.target as HTMLElement | null;
      if (target?.closest('input, select, textarea')) return;
      if (e.key !== ' ' && e.key.toLowerCase() !== 'm' && e.key.toLowerCase() !== 'j') return;
      // Also keeps Space from clicking a focused control button (e.g. Pause).
      e.preventDefault();
      onMatch();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [status, onMatch]);

  const trial = currentTrial(state);
  return (
    <Board
      state={state}
      stimulus={settings.stimulus}
      started={status !== 'idle'}
      won={status === 'finished'}
      phase={phase}
      intro={intro}
      item={visible && phase === 'trial' ? trial?.item ?? null : null}
      pressed={state.pressRtMs != null}
      flash={flash}
      onMatch={onMatch}
    />
  );
}
