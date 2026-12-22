import { useCallback, useEffect, useRef, useState } from 'react';
import type { GameProps } from '../../core/games/types';
import { Board, type Phase } from './Board';
import { answerSame, answerWhich, createTrial, GAPS, maxFitLevel, START_LEVEL, stepStaircase, summarize, type Answer, type Staircase, type Trial } from './engine';
import type { WordSpanSettings } from './settings';
import './wordspan.css';

const FIX_MS = 700;
const MASK_MS = 200;
const FEEDBACK_OK_MS = 800;
const FEEDBACK_BAD_MS = 1500;
const MASK_CHARS = '#%&@$';

const makeMask = (len: number) => Array.from({ length: len }, () => MASK_CHARS[Math.floor(Math.random() * MASK_CHARS.length)]).join('');

export function WordSpanGame({ settings, status, log, setStats, finish }: GameProps<WordSpanSettings>) {
  const fieldCh = useRef(60);
  const r = useRef({
    phase: 'idle' as Phase,
    n: 1,
    stair: { level: START_LEVEL, streak: 0 } as Staircase,
    trial: null as Trial | null,
    answers: [] as Answer[],
    picked: [] as string[],
    redo: false,
  });
  const [phase, setPhaseRaw] = useState<Phase>('idle');
  const [trial, setTrial] = useState<Trial | null>(null);
  const [masks, setMasks] = useState<[string, string]>(['', '']);
  const [picked, setPicked] = useState<string[]>([]);
  const [answers, setAnswers] = useState<Answer[]>([]);
  const [n, setN] = useState(1);
  const timer = useRef(0);

  const setPhase = (p: Phase) => {
    r.current.phase = p;
    setPhaseRaw(p);
  };

  const fitLevel = useCallback(() => maxFitLevel(fieldCh.current, settings.length), [settings.length]);

  /** Deals a trial at the current gap (capped to what fits) and runs fixation → flash. */
  const runTrial = useCallback(() => {
    const cur = r.current;
    window.clearTimeout(timer.current);
    const level = Math.min(cur.stair.level, fitLevel());
    const prev = cur.trial;
    cur.trial = createTrial(settings.question, settings.length, GAPS[level], Math.random, prev ? [prev.left, prev.right] : []);
    cur.picked = [];
    setTrial(cur.trial);
    setPicked([]);
    setMasks([makeMask(settings.length), makeMask(settings.length)]);
    log('trial_started', { n: cur.n, gap: cur.trial.gap });
    setPhase('fix');
    timer.current = window.setTimeout(() => setPhase('flash'), FIX_MS);
  }, [fitLevel, log, settings.length, settings.question]);

  useEffect(() => {
    const s = summarize(answers);
    setStats([
      { key: 'flash', label: 'Flash', value: `${Math.min(n, settings.trials)}/${settings.trials}` },
      { key: 'gap', label: 'Gap', value: trial ? trial.gap : GAPS[START_LEVEL] },
      { key: 'right', label: 'Right', value: s.right },
    ]);
  }, [answers, n, trial, settings.trials, setStats]);

  // The flash is timed by animation frames from the first frame it is on screen.
  useEffect(() => {
    if (phase !== 'flash' || status !== 'running') return;
    let start = 0;
    let frame = requestAnimationFrame(function loop(t) {
      if (!start) start = t;
      if (t - start >= settings.flashMs - 4) {
        setPhase('mask');
        timer.current = window.setTimeout(() => setPhase('respond'), MASK_MS);
        return;
      }
      frame = requestAnimationFrame(loop);
    });
    return () => cancelAnimationFrame(frame);
  }, [phase, status, settings.flashMs]);

  const next = useCallback(() => {
    const cur = r.current;
    if (cur.n >= settings.trials) {
      const s = summarize(cur.answers);
      setPhase('done');
      log('game_over', { right: s.right, trials: s.trials, reliableGap: s.reliableGap, widestRight: s.widestRight });
      finish({
        result: 'won',
        stats: { right: s.right, trials: s.trials, accuracy: `${Math.round((s.right / Math.max(1, s.trials)) * 100)}%`, gapSum: s.gapSum, reliableGap: s.reliableGap || '—', widestRight: s.widestRight || '—' },
      });
      return;
    }
    cur.n += 1;
    setN(cur.n);
    runTrial();
  }, [finish, log, runTrial, settings.trials]);

  const record = useCallback(
    (a: Answer) => {
      const cur = r.current;
      cur.answers = [...cur.answers, a];
      setAnswers(cur.answers);
      const before = cur.stair.level;
      cur.stair = stepStaircase(cur.stair, a.correct, fitLevel());
      log('answer', {
        n: a.n,
        gap: a.gap,
        left: a.left,
        right: a.right,
        saidSame: a.saidSame,
        picked: a.picked?.join(', '),
        found: a.found,
        correct: a.correct,
        nextGap: cur.stair.level !== before ? GAPS[cur.stair.level] : undefined,
      });
      setPhase('feedback');
      timer.current = window.setTimeout(next, a.correct ? FEEDBACK_OK_MS : FEEDBACK_BAD_MS);
    },
    [fitLevel, log, next],
  );

  const onSame = useCallback(
    (same: boolean) => {
      const cur = r.current;
      if (status !== 'running' || cur.phase !== 'respond' || !cur.trial || settings.question !== 'same') return;
      record(answerSame(cur.trial, cur.n, same));
    },
    [record, settings.question, status],
  );

  const onPick = useCallback(
    (word: string) => {
      const cur = r.current;
      if (status !== 'running' || cur.phase !== 'respond' || !cur.trial || settings.question !== 'which') return;
      cur.picked = cur.picked.includes(word) ? cur.picked.filter((w) => w !== word) : [...cur.picked, word];
      setPicked(cur.picked);
      if (cur.picked.length === 2) record(answerWhich(cur.trial, cur.n, cur.picked));
    },
    [record, settings.question, status],
  );

  // Start, and pausing: a flash cut short by a pause is dealt again with new words.
  useEffect(() => {
    const cur = r.current;
    if (status === 'running' && cur.phase === 'idle') runTrial();
    else if (status === 'paused' && (cur.phase === 'fix' || cur.phase === 'flash' || cur.phase === 'mask' || cur.phase === 'feedback')) {
      window.clearTimeout(timer.current);
      cur.redo = true;
    } else if (status === 'running' && cur.redo) {
      cur.redo = false;
      if (cur.phase === 'feedback') next();
      else runTrial();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [status]);

  useEffect(() => () => window.clearTimeout(timer.current), []);

  useEffect(() => {
    if (status !== 'running') return;
    const onKey = (e: KeyboardEvent) => {
      if (e.repeat || e.ctrlKey || e.metaKey || e.altKey) return;
      if (e.target instanceof Element && e.target.closest('input, select, textarea')) return;
      const cur = r.current;
      if (cur.phase !== 'respond' || !cur.trial) return;
      const k = e.key.toLowerCase();
      if (settings.question === 'same') {
        if (k === 's' || k === 'arrowleft') {
          e.preventDefault();
          onSame(true);
        } else if (k === 'd' || k === 'arrowright') {
          e.preventDefault();
          onSame(false);
        }
      } else {
        const i = Number(e.key);
        if (Number.isInteger(i) && i >= 1 && i <= cur.trial.options.length) {
          e.preventDefault();
          onPick(cur.trial.options[i - 1]);
        }
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [status, settings.question, onSame, onPick]);

  return (
    <Board
      phase={phase}
      question={settings.question}
      trial={trial}
      masks={masks}
      picked={picked}
      answers={answers}
      last={answers[answers.length - 1] ?? null}
      n={n}
      trials={settings.trials}
      length={settings.length}
      onFieldCh={(ch) => (fieldCh.current = ch)}
      onSame={onSame}
      onPick={onPick}
    />
  );
}
