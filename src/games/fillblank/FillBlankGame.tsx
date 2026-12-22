import { useCallback, useEffect, useRef, useState } from 'react';
import type { GameProps } from '../../core/games/types';
import { usePausableClock } from '../../core/session/usePausableClock';
import { Board, type Phase } from './Board';
import { answer, createGame, currentQuestion, isDone, summarize, type FillBlankState, type QuestionRecord } from './engine';
import type { FillBlankSettings } from './settings';
import './fillblank.css';

/** How long the filled-in sentence stays up after an answer (longer after a miss, to read it). */
const FEEDBACK_MS = 1100;
const FEEDBACK_MISS_MS = 2000;

export function FillBlankGame({ settings, status, log, setStats, finish }: GameProps<FillBlankSettings>) {
  const [state, setState] = useState(() => createGame(settings));
  const [phase, setPhase] = useState<Phase>('show');
  const [last, setLast] = useState<QuestionRecord | null>(null);
  const [timeLeft, setTimeLeft] = useState(1);
  const stateRef = useRef<FillBlankState>(state);
  const phaseRef = useRef<Phase>('show');
  const lastRef = useRef<QuestionRecord | null>(null);
  const statusRef = useRef(status);
  statusRef.current = status;
  const now = usePausableClock(status);
  /** When the current phase began, on the pausable clock (null before Start). */
  const phaseAt = useRef<number | null>(null);

  const goTo = useCallback(
    (p: Phase) => {
      phaseRef.current = p;
      phaseAt.current = now();
      setPhase(p);
    },
    [now],
  );

  const logQuestion = useCallback(
    (s: FillBlankState) => {
      const q = currentQuestion(s);
      if (q) log('question_shown', { n: s.records.length + 1, level: q.level, sentence: `${q.before}___${q.after}`, options: q.options.join(' / ') });
    },
    [log],
  );

  useEffect(() => {
    if (status === 'running' && phaseAt.current == null) {
      phaseAt.current = now();
      log('round_started', { level: settings.level, questions: settings.questions, questionSec: settings.questionSec });
      logQuestion(stateRef.current);
    }
  }, [status, now, log, logQuestion, settings.level, settings.questions, settings.questionSec]);

  const submit = useCallback(
    (given: number | null) => {
      if (phaseRef.current !== 'show' || phaseAt.current == null) return;
      const r = answer(stateRef.current, given, now() - phaseAt.current);
      if (!r) return;
      stateRef.current = r.state;
      lastRef.current = r.record;
      setState(r.state);
      setLast(r.record);
      const rec = r.record;
      log('answer', { n: r.state.records.length, level: rec.level, word: rec.word, given: rec.given, correct: rec.correct, rtMs: rec.rtMs, speedBonus: rec.speedBonus });
      goTo('feedback');
    },
    [goTo, log, now],
  );

  const endGame = useCallback(() => {
    goTo('done');
    const s = summarize(stateRef.current);
    log('finished', { correct: s.correct, wrong: s.wrong, timeouts: s.timeouts });
    finish({
      result: 'won',
      stats: { correct: s.correct, wrong: s.wrong, timeouts: s.timeouts, accuracy: s.accuracy, speedBonus: s.speedBonus, medianRtMs: s.correct ? s.medianRtMs : '—' },
    });
  }, [finish, goTo, log]);

  // One clock for the time limit and the feedback pause; it reads the pausable clock, so Pause freezes both.
  useEffect(() => {
    if (status !== 'running') return;
    const tick = () => {
      if (phaseAt.current == null) return;
      const elapsed = now() - phaseAt.current;
      const p = phaseRef.current;
      if (p === 'show') {
        setTimeLeft(Math.max(0, 1 - elapsed / stateRef.current.limitMs));
        if (elapsed >= stateRef.current.limitMs) submit(null);
      } else if (p === 'feedback' && elapsed >= (lastRef.current?.correct ? FEEDBACK_MS : FEEDBACK_MISS_MS)) {
        if (isDone(stateRef.current)) return endGame();
        setLast(null);
        setTimeLeft(1);
        goTo('show');
        logQuestion(stateRef.current);
      }
    };
    tick();
    const id = window.setInterval(tick, 50);
    return () => window.clearInterval(id);
  }, [status, now, submit, endGame, goTo, logQuestion]);

  const onPick = useCallback(
    (i: number) => {
      if (statusRef.current !== 'running') return;
      submit(i);
    },
    [submit],
  );

  useEffect(() => {
    if (status !== 'running') return;
    const onKey = (e: KeyboardEvent) => {
      if (e.repeat || e.ctrlKey || e.metaKey || e.altKey) return;
      if (e.target instanceof Element && e.target.closest('input, select, textarea')) return;
      if (e.key < '1' || e.key > '4' || e.key.length !== 1) return;
      e.preventDefault();
      onPick(Number(e.key) - 1);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [status, onPick]);

  useEffect(() => {
    const s = summarize(state);
    setStats([
      { key: 'question', label: 'Question', value: `${Math.min(s.answered + 1, state.questions.length)}/${state.questions.length}` },
      { key: 'correct', label: 'Right', value: s.correct },
      { key: 'speedBonus', label: 'Speed bonus', value: s.speedBonus },
    ]);
  }, [state, setStats]);

  return <Board state={state} phase={phase} started={status !== 'idle'} paused={status === 'paused'} won={status === 'finished'} timeLeft={timeLeft} last={last} onPick={onPick} />;
}
