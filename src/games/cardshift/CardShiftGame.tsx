import { useCallback, useEffect, useRef, useState } from 'react';
import type { GameProps } from '../../core/games/types';
import { usePausableClock } from '../../core/session/usePausableClock';
import { Board, type Feedback, type Phase } from './Board';
import { answer, cardText, createGame, currentTrial, summarize, targetPile, type CardShiftState } from './engine';
import { ANSWER_MS, FEEDBACK_MS, GAP_MS, type CardShiftSettings } from './settings';
import './cardshift.css';

export function CardShiftGame({ settings, status, log, setStats, finish }: GameProps<CardShiftSettings>) {
  const [state, setState] = useState(() => createGame(settings));
  const [phase, setPhase] = useState<Phase>('card');
  const [feedback, setFeedback] = useState<Feedback | null>(null);
  const [timeLeft, setTimeLeft] = useState(1);
  const stateRef = useRef<CardShiftState>(state);
  const phaseRef = useRef<Phase>('card');
  const statusRef = useRef(status);
  statusRef.current = status;
  const now = usePausableClock(status);
  /** When the current phase began, on the pausable clock. */
  const phaseAt = useRef<number | null>(null);
  const over = useRef(false);

  const goTo = useCallback((p: Phase, at: number) => {
    phaseRef.current = p;
    phaseAt.current = at;
    setPhase(p);
    if (p === 'card') setTimeLeft(1);
  }, []);

  useEffect(() => {
    if (status === 'running' && phaseAt.current == null) {
      log('game_started', { cards: settings.trials, switchRate: settings.switchRate, reversals: settings.reversals });
      goTo('card', now());
    }
  }, [status, now, log, goTo, settings]);

  // Before Start: a new deal when the settings change.
  const idle = status === 'idle';
  useEffect(() => {
    if (!idle) return;
    const s = createGame(settings);
    stateRef.current = s;
    setState(s);
  }, [idle, settings]);

  const end = useCallback(() => {
    if (over.current) return;
    over.current = true;
    const s = summarize(stateRef.current);
    const dash = (v: number | null, unit = '') => (v == null ? '—' : `${v}${unit}`);
    log('game_summary', {
      switchAccuracy: s.switchAccuracy,
      repeatAccuracy: s.repeatAccuracy,
      switchCostMs: s.switchCostMs,
      reversedAccuracy: s.reversedAccuracy,
      normalAccuracy: s.normalAccuracy,
      forgotReverse: s.forgotReverse,
    });
    finish({
      result: 'won',
      stats: {
        correct: s.correct,
        wrong: s.wrong,
        missed: s.missed,
        accuracy: s.accuracy,
        speedBonus: s.speedBonus,
        medianRtMs: s.correct ? s.medianRtMs : '—',
        switchCostMs: dash(s.switchCostMs),
        reversedAccuracy: dash(s.reversedAccuracy, '%'),
      },
    });
  }, [finish, log]);

  const record = useCallback(
    (pile: number | null, t: number) => {
      const prev = stateRef.current;
      const trial = currentTrial(prev);
      if (!trial || phaseAt.current == null) return;
      const r = answer(prev, pile, pile == null ? null : t - phaseAt.current);
      if (!r.answer) return;
      stateRef.current = r.state;
      setState(r.state);
      const target = targetPile(trial.card, trial.rule, trial.reversed);
      setFeedback({ pile, target, correct: r.answer.correct, id: r.state.answers.length });
      log('trial', {
        n: r.state.answers.length,
        rule: trial.rule,
        reversed: trial.reversed,
        switched: trial.switched,
        card: cardText(trial.card),
        pile: pile == null ? null : pile + 1,
        target: target + 1,
        result: pile == null ? 'miss' : r.answer.correct ? 'correct' : 'wrong',
        rtMs: r.answer.rtMs,
      });
      goTo('feedback', t);
    },
    [goTo, log],
  );

  // The clock: time out a card, then feedback → gap → next card. Pausing freezes it.
  useEffect(() => {
    if (status !== 'running') return;
    let frame = 0;
    const loop = () => {
      if (over.current || phaseAt.current == null) return;
      const t = now();
      const elapsed = t - phaseAt.current;
      const p = phaseRef.current;
      if (p === 'card') {
        setTimeLeft(Math.max(0, 1 - elapsed / ANSWER_MS));
        if (elapsed >= ANSWER_MS) record(null, t);
      } else if (p === 'feedback' && elapsed >= FEEDBACK_MS) {
        if (!currentTrial(stateRef.current)) return end();
        setFeedback(null);
        goTo('gap', t);
      } else if (p === 'gap' && elapsed >= GAP_MS) {
        goTo('card', t);
      }
      frame = requestAnimationFrame(loop);
    };
    frame = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(frame);
  }, [status, now, record, goTo, end]);

  useEffect(() => {
    const s = summarize(state);
    setStats([
      { key: 'card', label: 'Card', value: `${Math.min(state.answers.length + 1, state.trials.length)}/${state.trials.length}` },
      { key: 'correct', label: 'Right', value: s.correct },
      { key: 'errors', label: 'Errors', value: s.wrong + s.missed },
      { key: 'bonus', label: 'Speed bonus', value: s.speedBonus },
    ]);
  }, [state, setStats]);

  const onSort = useCallback(
    (pile: number) => {
      // Only while a card is up and waiting.
      if (statusRef.current !== 'running' || over.current || phaseRef.current !== 'card') return;
      record(pile, now());
    },
    [now, record],
  );

  // Number keys 1–4 pick a pile.
  useEffect(() => {
    if (status !== 'running') return;
    const onKey = (e: KeyboardEvent) => {
      if (e.repeat || e.ctrlKey || e.metaKey || e.altKey) return;
      const target = e.target as HTMLElement | null;
      if (target?.closest?.('input, select, textarea')) return;
      if (!/^[1-4]$/.test(e.key)) return;
      e.preventDefault();
      onSort(Number(e.key) - 1);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [status, onSort]);

  const won = status === 'finished';
  const answered = state.answers.length;
  // During feedback the card just answered stays up.
  const shown = phase === 'feedback' ? state.trials[answered - 1] : currentTrial(state);
  return (
    <Board
      trial={shown}
      phase={phase}
      feedback={feedback}
      timeLeft={timeLeft}
      index={phase === 'feedback' ? answered - 1 : answered}
      done={answered}
      total={state.trials.length}
      started={status !== 'idle' && status !== 'stopped'}
      won={won}
      summary={won ? summarize(state) : null}
      onSort={onSort}
    />
  );
}
