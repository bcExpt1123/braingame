import { useCallback, useEffect, useRef, useState } from 'react';
import type { GameProps } from '../../core/games/types';
import { usePausableClock } from '../../core/session/usePausableClock';
import { Board, type Feedback } from './Board';
import { cardText, createGame, currentCard, keyCards, ruleTimeline, sortCard, summarize, type HiddenRuleState } from './engine';
import { FEEDBACK_MS, type HiddenRuleSettings } from './settings';
import './hiddenrule.css';

const TICK_MS = 20;

export function HiddenRuleGame({ settings, status, log, setStats, finish }: GameProps<HiddenRuleSettings>) {
  const [state, setState] = useState(() => createGame(settings));
  const [feedback, setFeedback] = useState<Feedback | null>(null);
  const stateRef = useRef<HiddenRuleState>(state);
  const statusRef = useRef(status);
  statusRef.current = status;
  const now = usePausableClock(status);
  /** When the current card went up, or when the feedback started, on the pausable clock. */
  const shownAt = useRef<number | null>(null);
  const feedbackAt = useRef<number | null>(null);
  const over = useRef(false);
  const keys = keyCards(settings.attributes);

  useEffect(() => {
    if (status === 'running' && shownAt.current == null) {
      shownAt.current = now();
      const s = stateRef.current;
      // The rule is not logged: the session log is on screen while you play.
      log('game_started', { cards: s.deck.length, switchAfter: s.switchAfter, attributes: s.attributes });
    }
  }, [status, now, log]);

  const end = useCallback(() => {
    if (over.current) return;
    over.current = true;
    const s = summarize(stateRef.current);
    // Only now is it safe to show the rules and when they changed.
    log('rules_revealed', { rules: ruleTimeline(stateRef.current), perseverative: s.perseverative, categories: s.categories });
    finish({
      result: 'won',
      stats: {
        correct: s.correct,
        wrong: s.wrong,
        perseverative: s.perseverative,
        categories: s.categories,
        accuracy: s.accuracy,
        toFirstCategory: s.toFirstCategory || '—',
        medianRtMs: s.sorted ? s.medianRtMs : '—',
      },
    });
  }, [finish, log]);

  // After the feedback has been up long enough: the next card, or the end. Pausing freezes it.
  useEffect(() => {
    if (status !== 'running') return;
    const tick = () => {
      if (over.current || feedbackAt.current == null) return;
      const t = now();
      if (t - feedbackAt.current < FEEDBACK_MS) return;
      feedbackAt.current = null;
      if (!currentCard(stateRef.current)) return end();
      shownAt.current = t;
      setFeedback(null);
    };
    tick();
    const id = window.setInterval(tick, TICK_MS);
    return () => window.clearInterval(id);
  }, [status, now, end]);

  useEffect(() => {
    const s = summarize(state);
    setStats([
      { key: 'card', label: 'Card', value: `${Math.min(state.sorts.length + 1, state.deck.length)}/${state.deck.length}` },
      { key: 'correct', label: 'Right', value: s.correct },
      { key: 'wrong', label: 'Wrong', value: s.wrong },
      // No live count of rules found: it would go up on the very sort that changes the rule.
    ]);
  }, [state, setStats]);

  const onSort = useCallback(
    (key: number) => {
      // Ignored while the last card's feedback is up.
      if (statusRef.current !== 'running' || over.current || feedbackAt.current != null || shownAt.current == null) return;
      const t = now();
      const prev = stateRef.current;
      const card = currentCard(prev);
      const r = sortCard(prev, key, t - shownAt.current);
      if (!r.sort || !card) return;
      stateRef.current = r.state;
      setState(r.state);
      feedbackAt.current = t;
      setFeedback({ key, correct: r.sort.correct, card, id: r.state.sorts.length });
      log('sort', {
        n: r.state.sorts.length,
        card: cardText(card),
        key: key + 1,
        correct: r.sort.correct,
        rtMs: r.sort.rtMs,
      });
    },
    [log, now],
  );

  // Number keys 1–4 pick a key card.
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
  return (
    <Board
      state={state}
      keys={keys}
      started={status !== 'idle' && status !== 'stopped'}
      won={won}
      feedback={feedback}
      summary={won ? summarize(state) : null}
      onSort={onSort}
    />
  );
}
