import { useCallback, useEffect, useRef, useState } from 'react';
import type { GameProps } from '../../core/games/types';
import { usePausableClock } from '../../core/session/usePausableClock';
import { Board } from './Board';
import { answerTrial, makeTrials, RESPONSE_MS, summarize, type Answer, type Dir, type Trial } from './engine';
import { speedBonus } from './score';
import { DRIFT, type PointDriftSettings } from './settings';
import './pointdrift.css';

const GAP_MS = 450;
const FEEDBACK_MS = 500;
const KEYS: Record<string, Dir> = { ArrowLeft: 'left', ArrowRight: 'right', ArrowUp: 'up', ArrowDown: 'down', a: 'left', d: 'right', w: 'up', s: 'down' };

export function PointDriftGame({ settings, status, log, setStats, finish }: GameProps<PointDriftSettings>) {
  const now = usePausableClock(status);
  const [trials] = useState<Trial[]>(() => makeTrials(settings));
  const [idx, setIdx] = useState(-1);
  const [shown, setShown] = useState(false);
  const [elapsed, setElapsed] = useState(0);
  const [feedback, setFeedback] = useState<Answer | null>(null);
  const [answers, setAnswers] = useState<Answer[]>([]);
  const [done, setDone] = useState(false);
  const r = useRef({ idx: -1, phase: 'idle' as 'idle' | 'gap' | 'show' | 'feedback' | 'done', since: 0, answers: [] as Answer[], bonus: 0 });

  const record = useCallback(
    (said: Dir | null) => {
      const cur = r.current;
      if (cur.phase !== 'show') return;
      const t = trials[cur.idx];
      const rt = said == null ? null : now() - cur.since;
      const a = answerTrial(t, cur.idx + 1, said, rt);
      if (a.result === 'correct' && a.rtMs != null) cur.bonus += speedBonus(a.rtMs);
      cur.answers = [...cur.answers, a];
      cur.phase = 'feedback';
      cur.since = now();
      setAnswers(cur.answers);
      setFeedback(a);
      log('answer', { n: a.n, task: a.task, point: t.point, move: t.move, said: a.said, result: a.result, rtMs: a.rtMs, switched: a.switched });
    },
    [trials, now, log],
  );

  // One loop drives the gap, the drifting leaves, the answer deadline and the feedback, on the pausable clock.
  useEffect(() => {
    if (status !== 'running') return;
    const cur = r.current;
    if (cur.phase === 'idle') {
      log('round_started', { trials: settings.trials, switchRate: settings.switchRate, speed: settings.speed });
      cur.phase = 'gap';
      cur.since = now();
    }
    let frame = requestAnimationFrame(function loop() {
      const t = now() - cur.since;
      if (cur.phase === 'gap' && t >= GAP_MS) {
        cur.idx += 1;
        cur.phase = 'show';
        cur.since = now();
        setIdx(cur.idx);
        setShown(true);
        setFeedback(null);
        setElapsed(0);
      } else if (cur.phase === 'show') {
        if (t >= RESPONSE_MS) record(null);
        else setElapsed(t);
      } else if (cur.phase === 'feedback' && t >= FEEDBACK_MS) {
        if (cur.idx + 1 >= trials.length) {
          cur.phase = 'done';
          const s = summarize(cur.answers);
          setDone(true);
          log('game_over', { correct: s.correct, trials: s.trials, switchCostMs: s.switchCostMs });
          finish({
            result: 'won',
            stats: {
              correct: s.correct,
              switchCorrect: s.switchCorrect,
              speedBonus: cur.bonus,
              wrong: s.wrong,
              missed: s.missed,
              accuracy: `${s.accuracy}%`,
              medianMs: s.medianMs || '—',
              switchCostMs: s.switchCostMs,
              incongruentAccuracy: `${s.incongruentAccuracy}%`,
            },
          });
          return;
        }
        cur.phase = 'gap';
        cur.since = now();
        setShown(false);
        setFeedback(null);
      }
      frame = requestAnimationFrame(loop);
    });
    return () => cancelAnimationFrame(frame);
  }, [status, now, trials, record, log, finish, settings]);

  const onAnswer = useCallback(
    (d: Dir) => {
      if (status === 'running') record(d);
    },
    [status, record],
  );

  useEffect(() => {
    if (status !== 'running') return;
    const onKey = (e: KeyboardEvent) => {
      if (e.repeat || e.ctrlKey || e.metaKey || e.altKey) return;
      const d = KEYS[e.key.length === 1 ? e.key.toLowerCase() : e.key];
      if (!d) return;
      if (e.target instanceof Element && e.target.closest('input, select, textarea')) return;
      e.preventDefault();
      onAnswer(d);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [status, onAnswer]);

  useEffect(() => {
    const s = summarize(answers);
    setStats([
      { key: 'correct', label: 'Right', value: s.correct },
      { key: 'wrong', label: 'Wrong', value: s.wrong + s.missed },
      { key: 'switchCostMs', label: 'Switch cost', value: s.switchCostMs ? `${s.switchCostMs} ms` : '—' },
    ]);
  }, [answers, setStats]);

  const trial = idx >= 0 && (shown || feedback) ? trials[idx] : null;
  return (
    <Board
      trial={done ? null : trial}
      elapsedMs={elapsed}
      speed={DRIFT[settings.speed]}
      n={Math.max(1, idx + 1)}
      trials={trials.length}
      feedback={feedback}
      playing={status === 'running' && !done}
      started={status !== 'idle'}
      answers={answers}
      summary={done ? summarize(answers) : null}
      onAnswer={onAnswer}
    />
  );
}
