import { useCallback, useEffect, useRef, useState } from 'react';
import type { GameProps } from '../../core/games/types';
import { usePausableClock } from '../../core/session/usePausableClock';
import { Board, type Flash, type Phase } from './Board';
import { answer, cardLabel, createGame, currentIndex, isDone, optionsFor, summarize, trialCount, type AnswerId, type CardBackState } from './engine';
import { dimensionOf, GAP_MS, INTRO_GAP_MS, INTRO_MS, type CardBackSettings } from './settings';
import './cardback.css';

const TICK_MS = 20;

export function CardBackGame({ settings, status, log, setStats, finish }: GameProps<CardBackSettings>) {
  const [state, setState] = useState(() => createGame(settings));
  const [phase, setPhase] = useState<Phase>('intro');
  /** Index of the card on screen (or just gone, during a gap). */
  const [shown, setShown] = useState(0);
  const [flash, setFlash] = useState<Flash | null>(null);
  const stateRef = useRef<CardBackState>(state);
  const phaseRef = useRef<Phase>('intro');
  const shownRef = useRef(0);
  const statusRef = useRef(status);
  statusRef.current = status;
  const now = usePausableClock(status);
  const started = useRef(false);
  const phaseStart = useRef(0);
  const over = useRef(false);

  const goTo = useCallback((p: Phase, at: number) => {
    phaseRef.current = p;
    phaseStart.current = at;
    setPhase(p);
  }, []);

  const show = useCallback((i: number) => {
    shownRef.current = i;
    setShown(i);
  }, []);

  const logIntroCard = useCallback(
    (i: number) => {
      const s = stateRef.current;
      log('card_shown', { index: i + 1, n: s.n, card: cardLabel(s.cards[i]) });
    },
    [log],
  );

  useEffect(() => {
    if (status === 'running' && !started.current) {
      started.current = true;
      phaseStart.current = now();
      const s = stateRef.current;
      log('round_started', { n: s.n, dimension: dimensionOf(s.dimension).label.toLowerCase(), trials: trialCount(s), first: cardLabel(s.cards[0]) });
      logIntroCard(0);
    }
  }, [status, now, log, logIntroCard]);

  const endRound = useCallback(() => {
    if (over.current) return;
    over.current = true;
    const s = summarize(stateRef.current);
    log('round_done', { answered: s.answered, correct: s.correct, accuracy: s.accuracy, bestStreak: s.bestStreak, lureErrors: s.lureErrors });
    const stat = (id: AnswerId) => {
      const e = s.byExpected[id];
      return e ? `${e.correct}/${e.total}` : '—';
    };
    const stats: Record<string, string | number> = {
      correct: s.correct,
      wrong: s.wrong,
      accuracy: s.accuracy,
      medianRtMs: s.correct ? s.medianRtMs : '—',
      bestStreak: s.bestStreak,
      n: settings.n,
    };
    if (settings.dimension === 'both') {
      stats.sameSuit = stat('suit');
      stats.sameRank = stat('rank');
      stats.sameCard = stat('both');
      stats.neither = stat('none');
    } else {
      stats.matchesCaught = stat('match');
      stats.nonMatches = stat('none');
      stats.lureErrors = s.lureErrors;
    }
    finish({ result: 'won', stats });
  }, [finish, log, settings.dimension, settings.n]);

  // Intro cards and gaps run on the pausable clock; the cards to answer wait for an answer.
  useEffect(() => {
    if (status !== 'running') return;
    const tick = () => {
      if (over.current || !started.current) return;
      const t = now();
      const elapsed = t - phaseStart.current;
      const p = phaseRef.current;
      const n = stateRef.current.n;
      if (p === 'intro' && elapsed >= INTRO_MS) {
        goTo('introGap', t);
      } else if (p === 'introGap' && elapsed >= INTRO_GAP_MS) {
        const next = shownRef.current + 1;
        show(next);
        if (next < n) logIntroCard(next);
        goTo(next < n ? 'intro' : 'stim', t);
      } else if (p === 'gap' && elapsed >= GAP_MS) {
        if (isDone(stateRef.current)) return endRound();
        show(shownRef.current + 1);
        goTo('stim', t);
      }
    };
    tick();
    const id = window.setInterval(tick, TICK_MS);
    return () => window.clearInterval(id);
  }, [status, now, goTo, show, logIntroCard, endRound]);

  useEffect(() => {
    const s = summarize(state);
    setStats([
      { key: 'card', label: 'Card', value: `${Math.min(state.answers.length + 1, trialCount(state))}/${trialCount(state)}` },
      { key: 'correct', label: 'Right', value: s.correct },
      { key: 'wrong', label: 'Wrong', value: s.wrong },
      { key: 'medianRtMs', label: 'Median', value: s.correct ? `${s.medianRtMs} ms` : '—' },
    ]);
  }, [state, setStats]);

  const onAnswer = useCallback(
    (said: AnswerId) => {
      if (statusRef.current !== 'running' || over.current || phaseRef.current !== 'stim') return;
      const prev = stateRef.current;
      const i = currentIndex(prev);
      if (i !== shownRef.current) return;
      const t = now();
      const r = answer(prev, said, t - phaseStart.current);
      if (!r.record) return;
      stateRef.current = r.state;
      setState(r.state);
      log('answer', {
        trial: r.state.answers.length,
        back: cardLabel(prev.cards[i - prev.n]),
        card: cardLabel(prev.cards[i]),
        relation: r.record.relation,
        said: r.record.said,
        expected: r.record.expected,
        correct: r.record.correct,
        rtMs: r.record.rtMs,
      });
      setFlash({ kind: r.record.correct ? 'correct' : 'wrong', expected: r.record.expected, said, key: performance.now() });
      goTo('gap', t);
    },
    [goTo, log, now],
  );

  // ← / F no, → / J match; 1–4 for the four answers of a suit & rank round.
  useEffect(() => {
    if (status !== 'running') return;
    const options = optionsFor(settings.dimension);
    const onKey = (e: KeyboardEvent) => {
      if (e.repeat || e.ctrlKey || e.metaKey || e.altKey) return;
      const target = e.target as HTMLElement | null;
      if (target?.closest('input, select, textarea')) return;
      const k = e.key.toLowerCase();
      let said: AnswerId | undefined;
      if (settings.dimension === 'both') {
        const d = Number(k);
        if (d >= 1 && d <= options.length) said = options[d - 1];
      } else if (k === 'arrowleft' || k === 'f') said = 'none';
      else if (k === 'arrowright' || k === 'j') said = 'match';
      if (!said) return;
      e.preventDefault();
      onAnswer(said);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [status, onAnswer, settings.dimension]);

  const won = status === 'finished';
  return (
    <Board
      state={state}
      phase={phase}
      shown={shown}
      started={status !== 'idle' && status !== 'stopped'}
      won={won}
      flash={flash}
      summary={won ? summarize(state) : null}
      onAnswer={onAnswer}
    />
  );
}
