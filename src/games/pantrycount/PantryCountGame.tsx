import { useCallback, useEffect, useRef, useState } from 'react';
import type { GameProps } from '../../core/games/types';
import { usePausableClock } from '../../core/session/usePausableClock';
import { Board, type Phase } from './Board';
import { answerRound, createRound, describeMoves, summarize, type Answer, type Round } from './engine';
import { EVENT_MS, type PantryCountSettings } from './settings';
import './pantrycount.css';

/** "Round n: the box is empty" before the first move. */
const READY_MS = 1100;
/** The box stays open with the answer this long. */
const FEEDBACK_MS = 1900;
const TICK_MS = 30;

export function PantryCountGame({ settings, status, log, setStats, finish }: GameProps<PantryCountSettings>) {
  const now = usePausableClock(status);
  const [round, setRound] = useState<Round>(() => createRound(settings));
  const [phase, setPhase] = useState<Phase>('idle');
  const [moveIdx, setMoveIdx] = useState(0);
  const [answers, setAnswers] = useState<Answer[]>([]);
  const ref = useRef({ round, phase: 'idle' as Phase, moveIdx: 0, start: 0, roundNo: 1, answers: [] as Answer[], redeal: false });
  const eventMs = EVENT_MS[settings.speed];

  const go = useCallback(
    (p: Phase) => {
      ref.current.phase = p;
      ref.current.start = now();
      setPhase(p);
    },
    [now],
  );

  const beginRound = useCallback(
    (fresh: boolean) => {
      const r = ref.current;
      if (fresh) {
        r.round = createRound(settings);
        setRound(r.round);
      }
      r.moveIdx = 0;
      setMoveIdx(0);
      log('round_started', { round: r.roundNo, items: r.round.items.join(', '), moves: describeMoves(r.round.moves), asked: r.round.asked });
      go('ready');
    },
    [go, log, settings],
  );

  // Start, and pause: a pause while the moves play deals a new round, so it can't be used to rehearse.
  useEffect(() => {
    const r = ref.current;
    if (status === 'running' && r.phase === 'idle') beginRound(false);
    else if (status === 'paused' && (r.phase === 'ready' || r.phase === 'moves')) r.redeal = true;
    else if (status === 'running' && r.redeal) {
      r.redeal = false;
      log('round_redealt', { round: r.roundNo });
      beginRound(true);
    }
  }, [status, beginRound, log]);

  useEffect(() => {
    if (status !== 'running') return;
    const tick = () => {
      const r = ref.current;
      const elapsed = now() - r.start;
      if (r.phase === 'ready' && elapsed >= READY_MS) go('moves');
      else if (r.phase === 'moves') {
        const i = Math.floor(elapsed / eventMs);
        if (i >= r.round.moves.length) go('ask');
        else if (i !== r.moveIdx) {
          r.moveIdx = i;
          setMoveIdx(i);
        }
      } else if (r.phase === 'feedback' && elapsed >= FEEDBACK_MS) {
        if (r.roundNo >= settings.rounds) {
          const s = summarize(r.answers);
          go('done');
          log('game_over', { correct: s.correct, rounds: s.rounds, medianMs: s.medianMs });
          finish({ result: 'won', stats: { correct: s.correct, rounds: s.rounds, accuracy: s.accuracy, medianMs: s.medianMs || '—', offByOne: s.offByOne } });
        } else {
          r.roundNo += 1;
          beginRound(true);
        }
      }
    };
    const id = window.setInterval(tick, TICK_MS);
    return () => window.clearInterval(id);
  }, [status, now, go, eventMs, beginRound, finish, log, settings.rounds]);

  const onAnswer = useCallback(
    (n: number) => {
      const r = ref.current;
      if (status !== 'running' || r.phase !== 'ask') return;
      const a = answerRound(r.round, r.roundNo, n, now() - r.start);
      r.answers = [...r.answers, a];
      setAnswers(r.answers);
      log('answer', { ...a });
      go('feedback');
    },
    [status, now, go, log],
  );

  useEffect(() => {
    if (status !== 'running') return;
    const onKey = (e: KeyboardEvent) => {
      if (e.repeat || e.ctrlKey || e.metaKey || e.altKey || !/^[0-9]$/.test(e.key)) return;
      if ((e.target as HTMLElement | null)?.closest('input, select, textarea')) return;
      e.preventDefault();
      onAnswer(Number(e.key));
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [status, onAnswer]);

  useEffect(() => {
    const s = summarize(answers);
    setStats([
      { key: 'round', label: 'Round', value: `${Math.min(ref.current.roundNo, settings.rounds)} / ${settings.rounds}` },
      { key: 'correct', label: 'Right', value: s.correct },
      { key: 'wrong', label: 'Wrong', value: s.rounds - s.correct },
    ]);
  }, [answers, phase, setStats, settings.rounds]);

  const done = phase === 'done';
  return (
    <Board
      phase={status === 'idle' ? 'idle' : phase}
      round={round}
      roundNo={ref.current.roundNo}
      rounds={settings.rounds}
      move={phase === 'moves' ? round.moves[moveIdx] ?? null : null}
      moveKey={ref.current.roundNo * 100 + moveIdx}
      last={answers[answers.length - 1] ?? null}
      answers={answers}
      summary={done ? summarize(answers) : null}
      onAnswer={onAnswer}
    />
  );
}
