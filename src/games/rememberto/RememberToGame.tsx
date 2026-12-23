import { useCallback, useEffect, useRef, useState } from 'react';
import type { GameProps } from '../../core/games/types';
import { Board, type Fx } from './Board';
import { formatClock, pauseClock, readClock, resumeClock, startClock, type Clock } from './clock';
import { ACTION_KEYS, cardAt, createGame, isOver, itemById, openClock, pressAction, resolve, sortCard, summarize, type ActionKey, type Kind, type ResolveEvent, type RtState } from './engine';
import type { RememberToSettings } from './settings';
import './rememberto.css';

/** How long the clock stays open, game time. */
export const CLOCK_SHOW_MS = 3000;

export function RememberToGame({ settings, status, log, setStats, finish }: GameProps<RememberToSettings>) {
  const [state, setState] = useState<RtState>(() => createGame(settings));
  const [t, setT] = useState(0);
  const [clockUntil, setClockUntil] = useState(-1);
  const [sortFx, setSortFx] = useState<Fx>(null);
  const [actionFx, setActionFx] = useState<Partial<Record<ActionKey, Fx>>>({});
  /** The run starts on the study screen; game time starts when the player begins. */
  const [begun, setBegun] = useState(false);
  const r = useRef<{ state: RtState; clock: Clock | null; over: boolean }>({ state, clock: null, over: false });
  const statusRef = useRef(status);
  statusRef.current = status;

  const now = useCallback(() => (r.current.clock ? readClock(r.current.clock, performance.now()) : 0), []);

  const studyStart = useRef(0);
  useEffect(() => {
    if (status === 'running' && !studyStart.current) {
      studyStart.current = performance.now();
      log('reminders_shown', { reminders: r.current.state.reminders.map((x) => ({ key: x.key, kind: x.kind, item: x.item, at: x.atMs })) });
    }
  }, [status, log]);

  // Game time comes from a pure pausable clock: started when the player begins, frozen while paused.
  useEffect(() => {
    const cur = r.current;
    if (!cur.clock) return;
    const wall = performance.now();
    if (status === 'running') cur.clock = resumeClock(cur.clock, wall);
    else if (status === 'paused') cur.clock = pauseClock(cur.clock, wall);
  }, [status]);

  const onBegin = useCallback(() => {
    const cur = r.current;
    if (statusRef.current !== 'running' || cur.clock) return;
    cur.clock = startClock(performance.now());
    setBegun(true);
    log('round_started', { studySec: Math.round((performance.now() - studyStart.current) / 100) / 10, minutes: settings.minutes, speed: settings.speed, cards: cur.state.cards.length });
  }, [log, settings.minutes, settings.speed]);

  const logResolved = useCallback(
    (events: ResolveEvent[]) => {
      for (const e of events)
        if (e.kind === 'occasion_missed') log('reminder_missed', { key: e.reminder.key, kind: e.reminder.kind, item: e.reminder.item, due: Math.round(e.occasion.cueMs) });
        else log('card_missed', { card: e.card.index + 1, item: e.card.item });
    },
    [log],
  );

  const sync = useCallback(
    (time: number) => {
      const cur = r.current;
      const res = resolve(cur.state, time);
      cur.state = res.state;
      logResolved(res.events);
      return res.state;
    },
    [logResolved],
  );

  const end = useCallback(() => {
    const cur = r.current;
    if (cur.over) return;
    cur.over = true;
    const s = summarize(cur.state);
    log('round_over', { ...s });
    finish({ result: 'won', stats: { ...s } });
  }, [finish, log]);

  useEffect(() => {
    if (status !== 'running' || !begun) return;
    const cur = r.current;
    let raf = 0;
    const frame = () => {
      if (cur.over) return;
      const time = Math.min(now(), cur.state.durationMs);
      setState(sync(time));
      setT(time);
      if (isOver(cur.state, time)) return end();
      raf = requestAnimationFrame(frame);
    };
    raf = requestAnimationFrame(frame);
    return () => cancelAnimationFrame(raf);
  }, [status, begun, now, sync, end]);

  const live = () => statusRef.current === 'running' && !!r.current.clock && !r.current.over;

  const onSort = useCallback(
    (kind: Kind) => {
      if (!live()) return;
      const cur = r.current;
      const time = now();
      const res = sortCard(sync(time), time, kind);
      cur.state = res.state;
      setState(res.state);
      if (res.result === 'none') return;
      setSortFx((f) => ({ n: (f?.n ?? 0) + 1, kind: res.result === 'right' ? 'ok' : 'bad' }));
      if (res.result === 'wrong') log('sort_wrong', { card: res.card!.index + 1, item: res.card!.item, said: kind, is: itemById(res.card!.item).kind });
    },
    [now, sync, log],
  );

  const onAction = useCallback(
    (key: ActionKey) => {
      if (!live()) return;
      const cur = r.current;
      const time = now();
      const res = pressAction(sync(time), time, key);
      cur.state = res.state;
      setState(res.state);
      setActionFx((m) => ({ ...m, [key]: { n: (m[key]?.n ?? 0) + 1, kind: res.result.kind === 'on-time' ? 'ok' : 'bad' } }));
      if (res.result.kind === 'on-time') log('reminder_done', { key, kind: res.result.reminder.kind, item: res.result.reminder.item, due: res.result.occasion.cueMs, at: res.result.occasion.pressMs });
      else log('false_alarm', { key, at: Math.round(time) });
    },
    [now, sync, log],
  );

  const onClock = useCallback(() => {
    if (!live()) return;
    const cur = r.current;
    const time = now();
    cur.state = openClock(cur.state);
    setState(cur.state);
    setClockUntil(time + CLOCK_SHOW_MS);
    log('clock_opened', { at: Math.round(time), shows: formatClock(time) });
  }, [now, log]);

  useEffect(() => {
    if (status !== 'running' || !begun) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.ctrlKey || e.metaKey || e.altKey || e.repeat) return;
      if ((e.target as HTMLElement | null)?.closest('input, select, textarea')) return;
      const k = e.key.length === 1 ? e.key.toUpperCase() : e.key;
      if (k === 'F' || k === 'ArrowLeft') onSort('animal');
      else if (k === 'J' || k === 'ArrowRight') onSort('thing');
      else if (k === 'C') onClock();
      else if ((ACTION_KEYS as readonly string[]).includes(k)) onAction(k as ActionKey);
      else return;
      e.preventDefault();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [status, begun, onSort, onAction, onClock]);

  const s = summarize(state);
  const { onTime, falseAlarms, cardsRight } = s;
  useEffect(() => {
    setStats([
      { key: 'cards', label: 'Cards right', value: cardsRight },
      { key: 'false', label: 'False alarms', value: falseAlarms },
      // Reminders done are only shown at the end, so the stats bar gives nothing away.
    ]);
  }, [cardsRight, falseAlarms, setStats, onTime]);

  const phase = status === 'finished' ? 'done' : status === 'idle' ? 'idle' : !begun ? (status === 'running' || status === 'paused' ? 'study' : 'idle') : status === 'running' ? 'running' : 'paused';
  return (
    <Board
      state={state}
      phase={phase}
      card={status === 'running' ? cardAt(state, t) : null}
      clockMs={status === 'running' && t < clockUntil ? t : null}
      summary={phase === 'done' ? s : null}
      sortFx={sortFx}
      actionFx={actionFx}
      onSort={onSort}
      onAction={onAction}
      onClock={onClock}
      onBegin={onBegin}
    />
  );
}
