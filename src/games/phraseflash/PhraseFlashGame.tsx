import { useCallback, useEffect, useRef, useState } from 'react';
import { flushSync } from 'react-dom';
import type { GameProps } from '../../core/games/types';
import { usePausableClock } from '../../core/session/usePausableClock';
import { Board, type Phase } from './Board';
import { createGame, isOver, redeal, respond, summarize, type PhraseFlashState, type TrialRecord } from './engine';
import type { PhraseFlashSettings } from './settings';
import './phraseflash.css';

const FIX_MS = 600;
const MASK_MS = 250;
const FEEDBACK_MS = { pick: 1000, type: 1600 } as const;
/** A timed display ends in the frame nearest its time. */
const HALF_FRAME_MS = 8;
const MASK_CHARS = '#%&@$*';

const maskFor = (phrase: string) => phrase.replace(/\S/g, () => MASK_CHARS[Math.floor(Math.random() * MASK_CHARS.length)]);

export function PhraseFlashGame({ settings, status, log, setStats, finish }: GameProps<PhraseFlashSettings>) {
  const [state, setState] = useState(() => createGame(settings));
  const [phase, setPhase] = useState<Phase>('hold');
  const [mask, setMask] = useState('');
  const [last, setLast] = useState<{ record: TrialRecord; picked: number; options: string[]; answer: number } | null>(null);
  const stateRef = useRef<PhraseFlashState>(state);
  const phaseRef = useRef<Phase>('hold');
  const phaseStart = useRef(0);
  const shownAt = useRef(0);
  const shownMs = useRef(0);
  const statusRef = useRef(status);
  statusRef.current = status;
  const now = usePausableClock(status);
  const started = useRef(false);

  const goTo = useCallback(
    (p: Phase) => {
      phaseRef.current = p;
      phaseStart.current = now();
      setPhase(p);
    },
    [now],
  );

  const startTrial = useCallback(() => {
    const t = stateRef.current.trial;
    if (!t) return;
    setLast(null);
    setMask(maskFor(t.phrase));
    goTo('fix');
  }, [goTo]);

  // First start; a pause before the answer replays the trial with a new phrase.
  useEffect(() => {
    if (status === 'running') {
      if (!started.current) {
        started.current = true;
        startTrial();
      } else if (phaseRef.current === 'hold') {
        const s = redeal(stateRef.current);
        stateRef.current = s;
        setState(s);
        startTrial();
      }
    } else if (status === 'paused' && ['fix', 'flash', 'mask'].includes(phaseRef.current)) {
      phaseRef.current = 'hold';
      setPhase('hold');
    }
  }, [status, startTrial]);

  useEffect(() => {
    const s = summarize(state.records);
    setStats([
      { key: 'trial', label: 'Trial', value: `${Math.min(state.records.length + (state.trial ? 1 : 0), state.total)}/${state.total}` },
      { key: 'words', label: 'Words', value: state.trial?.words ?? state.level.length },
      { key: 'flash', label: 'Flash', value: `${state.trial?.flashMs ?? state.level.flashMs} ms` },
      { key: 'points', label: 'Points', value: s.points },
    ]);
  }, [state, setStats]);

  const onRespond = useCallback(
    (response: number | string) => {
      if (statusRef.current !== 'running' || phaseRef.current !== 'answer') return;
      const prev = stateRef.current;
      const t = prev.trial;
      if (!t) return;
      const r = respond(prev, response, shownMs.current, now() - phaseStart.current);
      if (!r.record) return;
      stateRef.current = r.state;
      setState(r.state);
      setLast({ record: r.record, picked: typeof response === 'number' ? response : -1, options: t.options, answer: t.answer });
      log('trial', {
        n: r.state.records.length,
        phrase: t.phrase,
        words: t.words,
        flashMs: t.flashMs,
        shownMs: r.record.shownMs,
        response: r.record.response,
        correct: r.record.correct,
        wordsRight: r.record.wordsRight,
        points: r.record.points,
        rtMs: r.record.rtMs,
        next: r.state.trial ? { words: r.state.trial.words, flashMs: r.state.trial.flashMs } : null,
      });
      goTo('feedback');
    },
    [goTo, log, now],
  );

  const endGame = useCallback(() => {
    const s = summarize(stateRef.current.records);
    goTo('done');
    log('game_over', { correct: s.correct, trials: s.trials, points: s.points, longest: s.longest, fastestMs: s.fastestMs });
    finish({
      result: 'won',
      stats: {
        correct: s.correct,
        trials: s.trials,
        accuracy: s.accuracy,
        wordsRight: s.wordsRight,
        points: s.points,
        longestPhrase: s.longest,
        fastestFlashMs: s.correct ? s.fastestMs : '—',
      },
    });
  }, [finish, goTo, log]);

  // The trial clock, frame by frame.
  useEffect(() => {
    if (status !== 'running') return;
    let frame = 0;
    const loop = () => {
      const p = phaseRef.current;
      const t = now();
      const elapsed = t - phaseStart.current;
      const trial = stateRef.current.trial;
      if (p === 'fix' && elapsed >= FIX_MS && trial) {
        flushSync(() => goTo('flash'));
        shownAt.current = now();
      } else if (p === 'flash' && trial && t - shownAt.current + HALF_FRAME_MS >= trial.flashMs) {
        flushSync(() => goTo('mask'));
        shownMs.current = now() - shownAt.current;
      } else if (p === 'mask' && elapsed >= MASK_MS) {
        goTo('answer');
      } else if (p === 'feedback' && elapsed >= FEEDBACK_MS[stateRef.current.mode]) {
        if (isOver(stateRef.current)) endGame();
        else startTrial();
      }
      if (phaseRef.current !== 'done') frame = requestAnimationFrame(loop);
    };
    frame = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(frame);
  }, [status, now, goTo, startTrial, endGame]);

  // 1–4 pick (the typing box handles its own keys).
  useEffect(() => {
    if (status !== 'running' || settings.answer !== 'pick') return;
    const onKey = (e: KeyboardEvent) => {
      if (e.repeat || e.ctrlKey || e.metaKey || e.altKey) return;
      if ((e.target as HTMLElement | null)?.closest('input, select, textarea')) return;
      if (/^[1-4]$/.test(e.key) && phaseRef.current === 'answer') {
        e.preventDefault();
        onRespond(Number(e.key) - 1);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [status, settings.answer, onRespond]);

  const won = status === 'finished';
  return (
    <Board
      state={state}
      phase={won ? 'done' : phase}
      mask={mask}
      last={last}
      started={status !== 'idle' && status !== 'stopped'}
      won={won}
      onRespond={onRespond}
    />
  );
}
