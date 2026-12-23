import { useCallback, useEffect, useRef, useState } from 'react';
import type { GameProps } from '../../core/games/types';
import { usePausableClock } from '../../core/session/usePausableClock';
import { Board, type Phase } from './Board';
import { dealSet, LETTERS, nextSize, scoreSet, summarize, SUM_TARGET, type SetPlan, type SetResult } from './engine';
import type { SumsLettersSettings } from './settings';
import './sumsletters.css';

/** How long each letter shows. */
export const LETTER_MS = 1000;
const TICK_MS = 25;

export function SumsLettersGame({ settings, status, log, setStats, finish }: GameProps<SumsLettersSettings>) {
  const [plan, setPlan] = useState<SetPlan>(() => dealSet(settings.startSize, settings.sums));
  const [phase, setPhase] = useState<Phase>('hold');
  const [step, setStep] = useState(0);
  const [sumLeft, setSumLeft] = useState(1);
  const [sumMark, setSumMark] = useState<'right' | 'wrong' | 'slow' | null>(null);
  const [recalled, setRecalled] = useState<(string | null)[]>([]);
  const [results, setResults] = useState<SetResult[]>([]);
  const now = usePausableClock(status);
  const r = useRef({ plan, phase: 'hold' as Phase, step: 0, phaseStart: 0, answers: [] as (boolean | null)[], recalled: [] as (string | null)[], results: [] as SetResult[], size: settings.startSize, logged: false });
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

  const startSet = useCallback(
    (p: SetPlan) => {
      const cur = r.current;
      cur.plan = p;
      cur.step = 0;
      cur.answers = [];
      cur.recalled = [];
      setPlan(p);
      setStep(0);
      setRecalled([]);
      setSumMark(null);
      setSumLeft(1);
      log('set_started', { set: cur.results.length + 1, size: p.size, letters: p.letters.join('') });
      goTo('sum');
    },
    [goTo, log],
  );

  useEffect(() => {
    const cur = r.current;
    if (status === 'running' && cur.phase === 'hold') {
      if (!cur.logged) {
        cur.logged = true;
        log('game_started', { startSize: settings.startSize, sums: settings.sums, sumMs: settings.sumMs, sets: settings.sets });
      }
      startSet(cur.plan);
    }
  }, [status, log, startSet, settings.startSize, settings.sums, settings.sumMs, settings.sets]);

  const answerSum = useCallback(
    (said: boolean | null) => {
      const cur = r.current;
      const sum = cur.plan.sums[cur.step];
      cur.answers = [...cur.answers, said];
      const mark = said == null ? 'slow' : said === sum.correct ? 'right' : 'wrong';
      setSumMark(mark);
      log('sum', { set: cur.results.length + 1, step: cur.step + 1, sum: sum.text, correct: sum.correct, said, rtMs: said == null ? null : Math.round(now() - cur.phaseStart) });
      goTo('letter');
    },
    [goTo, log, now],
  );

  useEffect(() => {
    if (status !== 'running' || (phase !== 'sum' && phase !== 'letter')) return;
    const id = window.setInterval(() => {
      const cur = r.current;
      const t = now() - cur.phaseStart;
      if (cur.phase === 'sum') {
        setSumLeft(Math.max(0, 1 - t / settings.sumMs));
        if (t >= settings.sumMs) answerSum(null);
      } else if (cur.phase === 'letter' && t >= LETTER_MS) {
        setSumMark(null);
        if (cur.step + 1 < cur.plan.size) {
          cur.step++;
          setStep(cur.step);
          setSumLeft(1);
          goTo('sum');
        } else {
          cur.step++;
          setStep(cur.step);
          goTo('recall');
        }
      }
    }, TICK_MS);
    return () => window.clearInterval(id);
  }, [status, phase, now, goTo, answerSum, settings.sumMs]);

  const onSum = useCallback(
    (yes: boolean) => {
      if (statusRef.current !== 'running' || r.current.phase !== 'sum') return;
      answerSum(yes);
    },
    [answerSum],
  );

  const onLetter = useCallback((l: string | null) => {
    const cur = r.current;
    if (statusRef.current !== 'running' || cur.phase !== 'recall' || cur.recalled.length >= cur.plan.size) return;
    cur.recalled = [...cur.recalled, l];
    setRecalled(cur.recalled);
  }, []);

  const onBack = useCallback(() => {
    const cur = r.current;
    if (statusRef.current !== 'running' || cur.phase !== 'recall') return;
    cur.recalled = cur.recalled.slice(0, -1);
    setRecalled(cur.recalled);
  }, []);

  const onSubmit = useCallback(() => {
    const cur = r.current;
    if (statusRef.current !== 'running' || cur.phase !== 'recall' || cur.recalled.length < cur.plan.size) return;
    const res = scoreSet(cur.plan, cur.recalled, cur.answers);
    cur.results = [...cur.results, res];
    setResults(cur.results);
    cur.size = nextSize(res.size, res.right, res.sumsRight / res.size >= SUM_TARGET);
    log('recall', {
      set: cur.results.length,
      letters: res.letters.join(''),
      recalled: res.recalled.map((x) => x ?? '–').join(''),
      right: res.right,
      size: res.size,
      sumsRight: res.sumsRight,
      factor: res.factor,
      points: res.points,
      next: cur.size,
    });
    goTo('feedback');
  }, [goTo, log]);

  const onNext = useCallback(() => {
    const cur = r.current;
    if (statusRef.current !== 'running' || cur.phase !== 'feedback') return;
    if (cur.results.length >= settings.sets) {
      goTo('done');
      const s = summarize(cur.results);
      finish({
        result: 'won',
        stats: { lettersRight: s.lettersRight, letters: s.letters, sumsRight: s.sumsRight, sums: s.sums, sumAccuracy: s.sumAccuracy, bestSpan: s.bestSpan || '—', points: s.points },
      });
      return;
    }
    startSet(dealSet(cur.size, settings.sums));
  }, [finish, goTo, settings.sets, settings.sums, startSet]);

  useEffect(() => {
    if (status !== 'running') return;
    const letters = new Set<string>(LETTERS);
    const onKey = (e: KeyboardEvent) => {
      if (e.repeat || e.ctrlKey || e.metaKey || e.altKey) return;
      if ((e.target as HTMLElement | null)?.closest('input, select, textarea')) return;
      const cur = r.current;
      if (cur.phase === 'sum' && (e.key === 'ArrowLeft' || e.key === 'ArrowRight')) {
        e.preventDefault();
        onSum(e.key === 'ArrowRight');
      } else if (cur.phase === 'recall') {
        const k = e.key.toUpperCase();
        if (letters.has(k)) {
          e.preventDefault();
          onLetter(k);
        } else if (e.key === ' ') {
          e.preventDefault();
          onLetter(null);
        } else if (e.key === 'Backspace') {
          e.preventDefault();
          onBack();
        } else if (e.key === 'Enter' && !(e.target as HTMLElement | null)?.closest('button')) {
          e.preventDefault();
          onSubmit();
        }
      } else if (cur.phase === 'feedback' && e.key === 'Enter' && !(e.target as HTMLElement | null)?.closest('button')) {
        e.preventDefault();
        onNext();
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [status, onSum, onLetter, onBack, onSubmit, onNext]);

  useEffect(() => {
    const s = summarize(results);
    setStats([
      { key: 'set', label: 'Set', value: `${Math.min(results.length + (phase === 'feedback' || phase === 'done' ? 0 : 1), settings.sets)}/${settings.sets}` },
      { key: 'size', label: 'Letters', value: plan.size },
      { key: 'right', label: 'In place', value: s.letters ? `${s.lettersRight}/${s.letters}` : '—' },
      { key: 'sums', label: 'Sums', value: s.sums ? `${s.sumAccuracy}%` : '—' },
    ]);
  }, [results, phase, plan.size, settings.sets, setStats]);

  return (
    <Board
      plan={plan}
      phase={phase}
      step={step}
      setNo={results.length + (phase === 'feedback' || phase === 'done' ? 0 : 1)}
      sets={settings.sets}
      sumLeft={sumLeft}
      sumMark={sumMark}
      recalled={recalled}
      result={phase === 'feedback' || phase === 'done' ? (results[results.length - 1] ?? null) : null}
      nextSize={r.current.size}
      summary={phase === 'done' ? summarize(results) : null}
      onSum={onSum}
      onLetter={onLetter}
      onBack={onBack}
      onSubmit={onSubmit}
      onNext={onNext}
    />
  );
}
