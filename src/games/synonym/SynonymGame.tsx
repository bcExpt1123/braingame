import { useCallback, useEffect, useRef, useState } from 'react';
import type { GameProps } from '../../core/games/types';
import { usePausableClock } from '../../core/session/usePausableClock';
import { Board, type Phase } from './Board';
import { answer, createGame, currentQuestion, isDone, summarize, type SynonymState, type QuestionRecord } from './engine';
import type { SynonymSettings } from './settings';
import './synonym.css';

/** How long the answer stays up (longer after a miss, to read it). */
const FEEDBACK_MS = 900;
const FEEDBACK_MISS_MS = 1800;

export function SynonymGame({ settings, status, log, setStats, finish }: GameProps<SynonymSettings>) {
  const [state, setState] = useState(() => createGame(settings));
  const [phase, setPhase] = useState<Phase>('show');
  const [last, setLast] = useState<QuestionRecord | null>(null);
  const [timeLeft, setTimeLeft] = useState(1);
  const stateRef = useRef<SynonymState>(state);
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
    (s: SynonymState) => {
      const q = currentQuestion(s);
      if (q) log('question_shown', { n: s.records.length + 1, word: q.word, options: q.options.join(' / ') });
    },
    [log],
  );

  useEffect(() => {
    if (status === 'running' && phaseAt.current == null) {
      phaseAt.current = now();
      log('round_started', { questions: settings.questions, options: settings.options, questionSec: settings.questionSec });
      logQuestion(stateRef.current);
    }
  }, [status, now, log, logQuestion, settings.questions, settings.options, settings.questionSec]);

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
      log('answer', { n: r.state.records.length, word: rec.word, synonym: rec.synonym, given: rec.given, trap: rec.trap, correct: rec.correct, rtMs: rec.rtMs, speedBonus: rec.speedBonus });
      goTo('feedback');
    },
    [goTo, log, now],
  );

  const endGame = useCallback(() => {
    goTo('done');
    const s = summarize(stateRef.current);
    log('finished', { correct: s.correct, wrong: s.wrong, timeouts: s.timeouts, ...s.traps });
    finish({
      result: 'won',
      stats: {
        correct: s.correct,
        wrong: s.wrong,
        timeouts: s.timeouts,
        accuracy: s.accuracy,
        speedBonus: s.speedBonus,
        medianRtMs: s.correct ? s.medianRtMs : '—',
        oppositesPicked: s.traps.antonym,
        lookalikesPicked: s.traps.lookalike,
        relatedPicked: s.traps.related,
      },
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
      if (e.key.length !== 1 || e.key < '1' || e.key > String(settings.options)) return;
      e.preventDefault();
      onPick(Number(e.key) - 1);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [status, onPick, settings.options]);

  useEffect(() => {
    const s = summarize(state);
    setStats([
      { key: 'question', label: 'Word', value: `${Math.min(s.answered + 1, state.questions.length)}/${state.questions.length}` },
      { key: 'correct', label: 'Right', value: s.correct },
      { key: 'speedBonus', label: 'Speed bonus', value: s.speedBonus },
    ]);
  }, [state, setStats]);

  return <Board state={state} phase={phase} started={status !== 'idle'} paused={status === 'paused'} won={status === 'finished'} timeLeft={timeLeft} last={last} onPick={onPick} />;
}
