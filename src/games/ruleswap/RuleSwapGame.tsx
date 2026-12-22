import { useCallback, useEffect, useRef, useState } from 'react';
import type { GameProps } from '../../core/games/types';
import { usePausableClock } from '../../core/session/usePausableClock';
import { Board } from './Board';
import { makeTrials, summarize, type Answer, type Trial } from './engine';
import { speedBonus } from './score';
import type { RuleSwapSettings } from './settings';
import './ruleswap.css';

const FEEDBACK_MS = 450;
const GAP_MS = 250;

export function RuleSwapGame({ settings, status, log, setStats, finish }: GameProps<RuleSwapSettings>) {
  const now = usePausableClock(status);
  const [trials] = useState<Trial[]>(() => makeTrials(settings));
  const [idx, setIdx] = useState(-1);
  const [feedback, setFeedback] = useState<Answer | null>(null);
  const [answers, setAnswers] = useState<Answer[]>([]);
  const [done, setDone] = useState(false);
  const r = useRef({ idx: -1, shownAt: 0, waiting: false, answers: [] as Answer[], bonus: 0 });
  const timer = useRef(0);

  const show = useCallback(
    (i: number) => {
      r.current.idx = i;
      r.current.shownAt = now();
      r.current.waiting = true;
      setIdx(i);
      setFeedback(null);
    },
    [now],
  );

  useEffect(() => {
    if (status === 'running' && r.current.idx === -1) {
      log('round_started', { trials: settings.trials, switchRate: settings.switchRate, cue: settings.cue });
      timer.current = window.setTimeout(() => show(0), GAP_MS);
    }
  }, [status, log, settings, show]);
  useEffect(() => () => window.clearTimeout(timer.current), []);

  const onPick = useCallback(
    (picked: 0 | 1) => {
      const cur = r.current;
      if (status !== 'running' || !cur.waiting) return;
      cur.waiting = false;
      const t = trials[cur.idx];
      const a: Answer = { n: cur.idx + 1, rule: t.rule, switched: t.switched, picked, correct: picked === t.answer, rtMs: Math.round(now() - cur.shownAt) };
      if (a.correct) cur.bonus += speedBonus(a.rtMs);
      cur.answers = [...cur.answers, a];
      setAnswers(cur.answers);
      setFeedback(a);
      log('answer', { ...a, target: `${t.target.color} ${t.target.shape}` });
      timer.current = window.setTimeout(() => {
        if (cur.idx + 1 >= trials.length) {
          const s = summarize(cur.answers);
          setDone(true);
          log('game_over', { correct: s.correct, trials: s.trials, switchCostMs: s.switchCostMs });
          finish({
            result: 'won',
            stats: {
              correct: s.correct,
              errors: s.errors,
              speedBonus: cur.bonus,
              accuracy: `${s.accuracy}%`,
              medianMs: s.medianMs || '—',
              switchCostMs: s.switchCostMs,
              medianSwitchMs: s.medianSwitchMs || '—',
              medianRepeatMs: s.medianRepeatMs || '—',
              switchErrors: s.switchErrors,
              repeatErrors: s.repeatErrors,
            },
          });
          return;
        }
        setFeedback(null);
        setIdx(-2);
        timer.current = window.setTimeout(() => show(cur.idx + 1), GAP_MS);
      }, FEEDBACK_MS);
    },
    [status, trials, now, log, finish, show],
  );

  useEffect(() => {
    if (status !== 'running') return;
    const onKey = (e: KeyboardEvent) => {
      if (e.repeat || e.ctrlKey || e.metaKey || e.altKey) return;
      if (e.target instanceof Element && e.target.closest('input, select, textarea')) return;
      if (e.key !== 'ArrowLeft' && e.key !== 'ArrowRight') return;
      e.preventDefault();
      onPick(e.key === 'ArrowLeft' ? 0 : 1);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [status, onPick]);

  useEffect(() => {
    const s = summarize(answers);
    setStats([
      { key: 'correct', label: 'Right', value: s.correct },
      { key: 'errors', label: 'Errors', value: s.errors },
      { key: 'switchCostMs', label: 'Switch cost', value: s.medianSwitchMs && s.medianRepeatMs ? `${s.switchCostMs} ms` : '—' },
    ]);
  }, [answers, setStats]);

  const trial = idx >= 0 ? trials[idx] : null;
  return (
    <Board
      trial={done ? null : trial}
      n={Math.max(1, r.current.idx + 1)}
      trials={trials.length}
      cueHidden={settings.cue === 'hidden'}
      feedback={feedback}
      playing={status === 'running' && !done}
      started={status !== 'idle'}
      answers={answers}
      summary={done ? summarize(answers) : null}
      onPick={onPick}
    />
  );
}
