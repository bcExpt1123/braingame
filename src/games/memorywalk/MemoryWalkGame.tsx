import { useCallback, useEffect, useRef, useState } from 'react';
import type { GameProps } from '../../core/games/types';
import { usePausableClock } from '../../core/session/usePausableClock';
import { Board, type Phase } from './Board';
import { dealWalk, judge, matchTyped, optionsFor, recallOrder, summarize, type Answer } from './engine';
import { STOPS, roomName } from './house';
import { ITEMS } from './items';
import type { MemoryWalkSettings } from './settings';
import './memorywalk.css';

const TURN_MS = 1400;
const FEEDBACK_MS = 1100;
const TICK_MS = 30;
const roomOf = (i: number) => roomName(STOPS[i].room);

export function MemoryWalkGame({ settings, status, log, setStats, finish }: GameProps<MemoryWalkSettings>) {
  const [walk] = useState(() => dealWalk(settings.stops));
  const [order] = useState(() => recallOrder(settings.stops, settings.order));
  const [phase, setPhase] = useState<Phase>('hold');
  const [stop, setStop] = useState(0);
  const [options, setOptions] = useState<number[]>([]);
  const [answers, setAnswers] = useState<Answer[]>([]);
  const now = usePausableClock(status);
  const r = useRef({ phase: 'hold' as Phase, stop: 0, phaseStart: 0, answers: [] as Answer[], logged: false });
  const statusRef = useRef(status);
  statusRef.current = status;

  const goTo = useCallback(
    (p: Phase) => {
      r.current.phase = p;
      r.current.phaseStart = now();
      setPhase(p);
    },
    [now],
  );
  const setS = (s: number) => {
    r.current.stop = s;
    setStop(s);
  };

  const ask = useCallback(
    (k: number) => {
      const s = order[k];
      setS(s);
      setOptions(optionsFor(walk, s));
      goTo('recall');
    },
    [goTo, order, walk],
  );

  const finishGame = useCallback(() => {
    goTo('done');
    const s = summarize(r.current.answers, roomOf);
    log('results', { right: s.right, elsewhere: s.elsewhere, stops: s.stops, rooms: s.byRoom.map((g) => `${g.room} ${g.right}/${g.total}`).join(', ') });
    finish({ result: 'won', stats: { right: s.right, elsewhere: s.elsewhere, wrong: s.wrong, stops: s.stops } });
  }, [finish, goTo, log]);

  useEffect(() => {
    const cur = r.current;
    if (status === 'running' && cur.phase === 'hold') {
      if (!cur.logged) {
        cur.logged = true;
        log('walk', { stops: settings.stops, stopMs: settings.stopMs, order: settings.order, answer: settings.answer, items: walk.map((it, i) => `${STOPS[i].name}: ${ITEMS[it].name}`).join(' · ') });
      }
      setS(0);
      goTo('study');
    }
  }, [status, log, goTo, walk, settings.stops, settings.stopMs, settings.order, settings.answer]);

  useEffect(() => {
    if (status !== 'running' || (phase !== 'study' && phase !== 'turn' && phase !== 'feedback')) return;
    const id = window.setInterval(() => {
      const cur = r.current;
      const t = now() - cur.phaseStart;
      if (cur.phase === 'study' && t >= settings.stopMs) {
        if (cur.stop + 1 < walk.length) {
          setS(cur.stop + 1);
          goTo('study');
        } else goTo('turn');
      } else if (cur.phase === 'turn' && t >= TURN_MS) ask(0);
      else if (cur.phase === 'feedback' && t >= FEEDBACK_MS) {
        const k = cur.answers.length;
        if (k >= walk.length) finishGame();
        else ask(k);
      }
    }, TICK_MS);
    return () => window.clearInterval(id);
  }, [status, phase, now, goTo, ask, finishGame, walk.length, settings.stopMs]);

  const answer = useCallback(
    (item: number | null, typed?: string) => {
      const cur = r.current;
      if (statusRef.current !== 'running' || cur.phase !== 'recall') return;
      const a: Answer = { stop: cur.stop, item, typed, verdict: judge(walk, cur.stop, item), rtMs: Math.round(now() - cur.phaseStart) };
      cur.answers = [...cur.answers, a];
      setAnswers(cur.answers);
      log('answer', {
        n: cur.answers.length,
        stop: STOPS[cur.stop].name,
        item: ITEMS[walk[cur.stop]].name,
        said: item == null ? (typed ? `“${typed}”` : null) : ITEMS[item].name,
        verdict: a.verdict,
        rtMs: a.rtMs,
      });
      goTo('feedback');
    },
    [goTo, log, now, walk],
  );

  const onPick = useCallback((item: number | null) => answer(item), [answer]);
  const onType = useCallback(
    (typed: string) => {
      if (!typed.trim()) return;
      answer(matchTyped(typed), typed.trim());
    },
    [answer],
  );

  useEffect(() => {
    if (status !== 'running' || settings.answer !== 'pick') return;
    const onKey = (e: KeyboardEvent) => {
      if (e.repeat || e.ctrlKey || e.metaKey || e.altKey) return;
      if ((e.target as HTMLElement | null)?.closest('input, select, textarea')) return;
      const k = Number(e.key);
      if (r.current.phase === 'recall' && Number.isInteger(k) && k >= 1 && k <= options.length) {
        e.preventDefault();
        onPick(options[k - 1]);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [status, settings.answer, options, onPick]);

  useEffect(() => {
    const s = summarize(answers, roomOf);
    setStats([
      { key: 'right', label: 'Right', value: s.right },
      { key: 'elsewhere', label: 'Other stop', value: s.elsewhere },
      { key: 'left', label: 'To go', value: phase === 'hold' || phase === 'study' || phase === 'turn' ? settings.stops : settings.stops - answers.length },
    ]);
  }, [answers, phase, settings.stops, setStats]);

  return (
    <Board
      walk={walk}
      phase={phase}
      stop={stop}
      asked={answers.length}
      total={settings.stops}
      options={options}
      answers={answers}
      last={answers[answers.length - 1] ?? null}
      mode={settings.answer}
      summary={phase === 'done' ? summarize(answers, roomOf) : null}
      onPick={onPick}
      onType={onType}
    />
  );
}
