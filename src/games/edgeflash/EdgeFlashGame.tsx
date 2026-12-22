import { useCallback, useEffect, useRef, useState } from 'react';
import type { GameProps } from '../../core/games/types';
import { Board, type Phase } from './Board';
import { CARD_H, CARD_W } from './Glyphs';
import { answerTrial, createTrial, nextFlash, summarize, type Answer, type Trial } from './engine';
import { trialPoints } from './score';
import type { EdgeFlashSettings } from './settings';
import './edgeflash.css';

const FIX_MS = 700;
const MASK_MS = 250;
const FEEDBACK_MS = 1300;

/** Random strokes inside one card, shown right after the flash so it can't linger as an afterimage. */
function cardMask(): string {
  let d = '';
  for (let i = 0; i < 16; i++) {
    const x = (Math.random() - 0.5) * (CARD_W - 3);
    const y = (Math.random() - 0.5) * (CARD_H - 3);
    const b = Math.random() * Math.PI;
    const l = 1.2 + Math.random() * 2.2;
    d += `M${(x - l * Math.cos(b)).toFixed(1)} ${(y - l * Math.sin(b)).toFixed(1)}L${(x + l * Math.cos(b)).toFixed(1)} ${(y + l * Math.sin(b)).toFixed(1)}`;
  }
  return d;
}
const makeMasks = (n: number) => Array.from({ length: n }, cardMask);

export function EdgeFlashGame({ settings, status, log, setStats, finish }: GameProps<EdgeFlashSettings>) {
  const [trial, setTrial] = useState<Trial>(() => createTrial(settings.cards, settings.startMs));
  const [phase, setPhaseRaw] = useState<Phase>('idle');
  const [n, setN] = useState(1);
  const [masks, setMasks] = useState(() => makeMasks(settings.cards));
  const [picked, setPicked] = useState<number[]>([]);
  const [answers, setAnswers] = useState<Answer[]>([]);
  const r = useRef({ phase: 'idle' as Phase, trial, n: 1, answers: [] as Answer[], points: 0, redo: false, picked: [] as number[] });
  const timer = useRef(0);

  const setPhase = (p: Phase) => {
    r.current.phase = p;
    setPhaseRaw(p);
  };

  const runTrial = useCallback(() => {
    window.clearTimeout(timer.current);
    setMasks(makeMasks(settings.cards));
    r.current.picked = [];
    setPicked([]);
    setPhase('fix');
    timer.current = window.setTimeout(() => setPhase('flash'), FIX_MS);
  }, [settings.cards]);

  const logTrial = useCallback(
    (t: Trial, num: number) => log('trial_started', { n: num, flashMs: t.flashMs, cards: t.cards.length, symbol: t.cards[t.pair[0]].symbol }),
    [log],
  );

  // The flash is timed by animation frames from its first frame on screen.
  useEffect(() => {
    if (phase !== 'flash' || status !== 'running') return;
    let start = 0;
    let frame = requestAnimationFrame(function loop(t) {
      if (!start) start = t;
      if (t - start >= r.current.trial.flashMs - 4) {
        setPhase('mask');
        timer.current = window.setTimeout(() => setPhase('pick'), MASK_MS);
        return;
      }
      frame = requestAnimationFrame(loop);
    });
    return () => cancelAnimationFrame(frame);
  }, [phase, status]);

  const next = useCallback(() => {
    const cur = r.current;
    const last = cur.answers[cur.answers.length - 1];
    const upcoming = nextFlash(last.flashMs, last.correct);
    if (cur.n >= settings.trials) {
      const s = summarize(cur.answers, upcoming);
      setPhase('done');
      log('game_over', { correct: s.correct, trials: s.trials, finalMs: s.finalMs, thresholdMs: s.thresholdMs });
      finish({
        result: 'won',
        stats: { points: cur.points, correct: s.correct, halfRight: s.halfRight, accuracy: `${s.accuracy}%`, finalMs: s.finalMs, thresholdMs: s.thresholdMs, bestMs: s.bestMs || '—' },
      });
      return;
    }
    cur.n += 1;
    cur.trial = createTrial(settings.cards, upcoming);
    setN(cur.n);
    setTrial(cur.trial);
    logTrial(cur.trial, cur.n);
    runTrial();
  }, [settings, log, finish, runTrial, logTrial]);

  useEffect(() => {
    const cur = r.current;
    if (status === 'running' && cur.phase === 'idle') {
      logTrial(cur.trial, 1);
      runTrial();
    } else if (status === 'paused' && (cur.phase === 'fix' || cur.phase === 'flash' || cur.phase === 'mask' || cur.phase === 'feedback')) {
      window.clearTimeout(timer.current);
      cur.redo = true;
    } else if (status === 'running' && cur.redo) {
      cur.redo = false;
      if (cur.phase === 'feedback') next();
      else {
        // New cards at the same flash time: the same layout again would be a second look.
        cur.trial = createTrial(settings.cards, cur.trial.flashMs);
        setTrial(cur.trial);
        runTrial();
      }
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [status]);

  useEffect(() => () => window.clearTimeout(timer.current), []);

  const onPick = useCallback(
    (i: number) => {
      const cur = r.current;
      if (status !== 'running' || cur.phase !== 'pick' || i < 0 || i >= cur.trial.cards.length) return;
      // A second tap on the same card takes it back.
      if (cur.picked.includes(i)) {
        cur.picked = cur.picked.filter((p) => p !== i);
        setPicked(cur.picked);
        return;
      }
      cur.picked = [...cur.picked, i];
      setPicked(cur.picked);
      if (cur.picked.length < 2) return;
      const a = answerTrial(cur.trial, cur.n, [cur.picked[0], cur.picked[1]]);
      if (a.correct) cur.points += trialPoints(a.flashMs);
      cur.answers = [...cur.answers, a];
      setAnswers(cur.answers);
      log('answer', { n: a.n, flashMs: a.flashMs, picked: a.picked.map((p) => p + 1), pair: a.pair.map((p) => p + 1), hits: a.hits, correct: a.correct });
      setPhase('feedback');
      timer.current = window.setTimeout(next, FEEDBACK_MS);
    },
    [status, log, next],
  );

  useEffect(() => {
    if (status !== 'running') return;
    const onKey = (e: KeyboardEvent) => {
      if (e.repeat || e.ctrlKey || e.metaKey || e.altKey) return;
      if (e.target instanceof Element && e.target.closest('input, select, textarea')) return;
      const k = Number(e.key);
      if (!Number.isInteger(k) || k < 1 || k > 8 || r.current.phase !== 'pick') return;
      e.preventDefault();
      onPick(k - 1);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [status, onPick]);

  useEffect(() => {
    setStats([
      { key: 'trial', label: 'Trial', value: `${Math.min(n, settings.trials)} / ${settings.trials}` },
      { key: 'flash', label: 'Flash', value: `${trial.flashMs} ms` },
      { key: 'correct', label: 'Pairs', value: answers.filter((a) => a.correct).length },
    ]);
  }, [answers, n, trial.flashMs, setStats, settings.trials]);

  const done = phase === 'done';
  const lastA = answers[answers.length - 1];
  return (
    <Board
      phase={status === 'idle' ? 'idle' : phase}
      trial={trial}
      n={n}
      trials={settings.trials}
      masks={masks}
      picked={picked}
      last={lastA ?? null}
      answers={answers}
      summary={done && lastA ? summarize(answers, nextFlash(lastA.flashMs, lastA.correct)) : null}
      onPick={onPick}
    />
  );
}
