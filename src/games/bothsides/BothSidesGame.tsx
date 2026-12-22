import { useCallback, useEffect, useRef, useState } from 'react';
import type { GameProps } from '../../core/games/types';
import { usePausableClock } from '../../core/session/usePausableClock';
import { median } from '../../core/trials/stats';
import { Board, type Flash } from './Board';
import { addFalseAlarm, addHit, addMiss, emptyTally, GAPS, gapPercent, hitPoints, nextAxis, nextFrame, stepGap, type Axis, type Frame, type Stair, type Tally } from './engine';
import type { BothSidesSettings } from './settings';
import './bothsides.css';

export function BothSidesGame({ settings, status, log, setStats, finish }: GameProps<BothSidesSettings>) {
  const firstAxis: Axis = settings.direction === 'tb' ? 'tb' : 'lr';
  const [frame, setFrame] = useState<Frame>(() => nextFrame(settings.feature, null, firstAxis));
  const [stair, setStair] = useState<Stair>({ level: settings.startLevel, streak: 0 });
  const [tally, setTally] = useState<Tally>(emptyTally);
  const [flash, setFlash] = useState<Flash | null>(null);
  const [left, setLeft] = useState(settings.roundS);
  const [done, setDone] = useState(false);
  const now = usePausableClock(status);
  const r = useRef({ frame, stair, tally, frameStart: 0, nextAt: 0, endAt: 0, responded: false, started: false, done: false, n: 0 });

  useEffect(() => {
    setStats([
      { key: 'time', label: 'Left', value: `${left} s` },
      { key: 'gap', label: 'Gap', value: `${gapPercent(GAPS[stair.level])}%` },
      { key: 'caught', label: 'Caught', value: tally.hits },
      { key: 'fa', label: 'False', value: tally.falseAlarms },
    ]);
  }, [left, stair, tally, setStats]);

  const show = (f: Frame) => {
    const cur = r.current;
    cur.frame = f;
    cur.responded = false;
    cur.frameStart = now();
    cur.nextAt = cur.frameStart + settings.changeMs;
    cur.n += 1;
    setFrame(f);
  };

  const end = useCallback(() => {
    const cur = r.current;
    if (cur.done) return;
    cur.done = true;
    setDone(true);
    setLeft(0);
    const t = cur.tally;
    const hitPts = t.points + t.falseAlarms * 5;
    log('game_over', { hits: t.hits, misses: t.misses, falseAlarms: t.falseAlarms, widest: gapPercent(t.widestHit) });
    finish({
      result: 'won',
      stats: {
        hits: t.hits,
        misses: t.misses,
        falseAlarms: t.falseAlarms,
        hitPoints: hitPts,
        widestGap: t.widestHit ? `${gapPercent(t.widestHit)}%` : '—',
        finalGap: `${gapPercent(GAPS[cur.stair.level])}%`,
        medianRt: t.rts.length ? Math.round(median(t.rts)) : '—',
      },
    });
  }, [finish, log]);

  // Frames change on a steady beat, on the pausable clock.
  useEffect(() => {
    if (status !== 'running' || done) return;
    const cur = r.current;
    if (!cur.started) {
      cur.started = true;
      cur.endAt = now() + settings.roundS * 1000;
      log('round_started', { gap: gapPercent(GAPS[cur.stair.level]), feature: settings.feature, changeMs: settings.changeMs });
      show(cur.frame);
    }
    let raf = requestAnimationFrame(function tick() {
      const t = now();
      if (t >= cur.endAt) {
        end();
        return;
      }
      setLeft(Math.ceil((cur.endAt - t) / 1000));
      if (t >= cur.nextAt) {
        const f = cur.frame;
        if (f.match && !cur.responded) {
          cur.tally = addMiss(cur.tally);
          setTally(cur.tally);
          const before = cur.stair.level;
          cur.stair = stepGap(cur.stair, false);
          setStair(cur.stair);
          setFlash({ kind: 'miss', key: cur.n });
          log('miss', { gap: gapPercent(GAPS[before]), nextGap: gapPercent(GAPS[cur.stair.level]) });
        }
        show(nextFrame(settings.feature, f, nextAxis(settings.direction, f.axis, f.match)));
      }
      raf = requestAnimationFrame(tick);
    });
    return () => cancelAnimationFrame(raf);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [status, done]);

  const respond = useCallback(() => {
    const cur = r.current;
    if (status !== 'running' || cur.done || !cur.started || cur.responded) return;
    cur.responded = true;
    const gap = GAPS[cur.stair.level];
    if (cur.frame.match) {
      const rt = now() - cur.frameStart;
      cur.tally = addHit(cur.tally, gap, rt);
      cur.stair = stepGap(cur.stair, true);
      setFlash({ kind: 'hit', key: cur.n, points: hitPoints(gap) });
      log('hit', { gap: gapPercent(gap), rtMs: Math.round(rt), points: hitPoints(gap), nextGap: gapPercent(GAPS[cur.stair.level]) });
    } else {
      cur.tally = addFalseAlarm(cur.tally);
      setFlash({ kind: 'false', key: cur.n });
      log('false_alarm', { gap: gapPercent(gap) });
    }
    setTally(cur.tally);
    setStair(cur.stair);
  }, [log, now, status]);

  useEffect(() => {
    if (status !== 'running') return;
    const onKey = (e: KeyboardEvent) => {
      if (e.repeat || e.ctrlKey || e.metaKey || e.altKey) return;
      if (e.target instanceof Element && e.target.closest('input, select, textarea')) return;
      if (e.key !== ' ' && e.key.toLowerCase() !== 'j') return;
      // Also keeps Space from clicking a focused control button (e.g. Pause).
      e.preventDefault();
      respond();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [status, respond]);

  return (
    <Board
      frame={frame}
      gap={GAPS[stair.level]}
      feature={settings.feature}
      flash={flash}
      tally={tally}
      running={status === 'running' && !done}
      started={status !== 'idle'}
      paused={status === 'paused'}
      won={done}
      onRespond={respond}
    />
  );
}
