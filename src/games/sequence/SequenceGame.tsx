import { useCallback, useEffect, useRef, useState } from 'react';
import type { GameProps } from '../../core/games/types';
import { usePausableClock } from '../../core/session/usePausableClock';
import { Board, type Feedback, type Phase, type Tap } from './Board';
import { createGame, enter, MAX_LENGTH, sequenceText, summarize, type SequenceState } from './engine';
import { LIT_SHARE, speedOf, type SequenceSettings } from './settings';
import './sequence.css';

/** "Watch" pause before each playback. */
const LEAD_MS = 700;
/** Pause after an attempt before the next playback; longer after a mistake so the answer can be read. */
const FEEDBACK_OK_MS = 900;
const FEEDBACK_WRONG_MS = 1800;
const TICK_MS = 25;

export function SequenceGame({ settings, status, log, setStats, finish }: GameProps<SequenceSettings>) {
  const [state, setState] = useState(() => createGame(settings));
  const [phase, setPhase] = useState<Phase>('lead');
  const [lit, setLit] = useState<number | null>(null);
  const [tap, setTap] = useState<Tap | null>(null);
  const [feedback, setFeedback] = useState<Feedback | null>(null);
  const stepMs = speedOf(settings.speed).stepMs;
  const stateRef = useRef<SequenceState>(state);
  const phaseRef = useRef<Phase>('lead');
  const litRef = useRef<number | null>(null);
  const statusRef = useRef(status);
  statusRef.current = status;
  const now = usePausableClock(status);
  const phaseStart = useRef<number | null>(null);
  const feedbackMs = useRef(FEEDBACK_OK_MS);
  /** Set when the last life was lost: the game ends once the mistake has been shown. */
  const endAfterFeedback = useRef(false);

  const fmt = useCallback((items: readonly number[]) => sequenceText(settings.mode, settings.grid, items), [settings.mode, settings.grid]);

  const goTo = useCallback((p: Phase, at: number) => {
    phaseRef.current = p;
    phaseStart.current = at;
    setPhase(p);
  }, []);

  const showLit = (item: number | null) => {
    if (litRef.current === item) return;
    litRef.current = item;
    setLit(item);
  };

  const logRoundStart = useCallback(
    (s: SequenceState) => {
      // Length only: the session log is on screen, so it must not show the sequence before it is entered.
      log('round_started', { round: s.rounds.length + 1, length: s.length, livesLeft: s.livesLeft });
    },
    [log],
  );

  useEffect(() => {
    if (status === 'running' && phaseStart.current == null) {
      phaseStart.current = now();
      logRoundStart(stateRef.current);
    }
  }, [status, now, logRoundStart]);

  const endGame = useCallback(
    (s: SequenceState) => {
      const sum = summarize(s.rounds);
      const reason = s.livesLeft <= 0 ? 'lives' : 'max';
      log('game_over', { reason, bestSpan: sum.bestSpan, recalled: sum.recalled, maxLength: MAX_LENGTH });
      finish({
        result: 'won',
        stats: {
          bestSpan: sum.bestSpan,
          recalled: sum.recalled,
          mistakes: sum.mistakes,
          attempts: sum.attempts,
          recalledItems: sum.recalledItems,
          msPerItem: sum.recalled ? sum.msPerItem : '—',
          startLength: settings.startLength,
        },
      });
    },
    [finish, log, settings.startLength],
  );

  // Phase loop on the pausable clock: lead-in → playback → (input) → feedback → lead-in …
  useEffect(() => {
    if (status !== 'running') return;
    const tick = () => {
      if (phaseStart.current == null) return;
      const s = stateRef.current;
      const elapsed = now() - phaseStart.current;
      switch (phaseRef.current) {
        case 'lead':
          if (elapsed >= LEAD_MS) goTo('show', phaseStart.current + LEAD_MS);
          break;
        case 'show': {
          const total = s.sequence.length * stepMs;
          if (elapsed >= total) {
            showLit(null);
            goTo('input', phaseStart.current + total);
            break;
          }
          const i = Math.floor(elapsed / stepMs);
          showLit(elapsed - i * stepMs < stepMs * LIT_SHARE ? i : null);
          break;
        }
        case 'feedback':
          if (elapsed >= feedbackMs.current && endAfterFeedback.current) {
            endAfterFeedback.current = false;
            goTo('done', phaseStart.current + feedbackMs.current);
            endGame(s);
          } else if (elapsed >= feedbackMs.current) {
            setFeedback(null);
            setTap(null);
            goTo('lead', phaseStart.current + feedbackMs.current);
            logRoundStart(s);
          }
          break;
        default:
          break;
      }
    };
    tick();
    const id = window.setInterval(tick, TICK_MS);
    return () => window.clearInterval(id);
  }, [status, now, stepMs, goTo, logRoundStart, endGame]);

  useEffect(() => {
    const sum = summarize(state.rounds);
    setStats([
      { key: 'length', label: 'Length', value: state.length },
      { key: 'bestSpan', label: 'Best span', value: sum.bestSpan },
      { key: 'lives', label: 'Lives', value: `${state.livesLeft}/${state.lives}` },
      { key: 'recalled', label: 'Recalled', value: sum.recalled },
    ]);
  }, [state, setStats]);

  const onPick = useCallback(
    (item: number) => {
      if (statusRef.current !== 'running' || phaseRef.current !== 'input' || phaseStart.current == null) return;
      const prev = stateRef.current;
      const t = now();
      const r = enter(prev, item, t - phaseStart.current);
      if (r.outcome === 'ignored') return;
      stateRef.current = r.state;
      setState(r.state);
      const ok = r.outcome !== 'wrong';
      setTap({ item, kind: ok ? 'ok' : 'bad', key: performance.now() });
      if (!r.record) return;

      const rec = r.record;
      const round = r.state.rounds.length;
      if (rec.correct) {
        log('recalled', { round, length: rec.length, sequence: fmt(rec.sequence), timeMs: rec.timeMs });
      } else {
        log('wrong', { round, length: rec.length, sequence: fmt(rec.sequence), entered: fmt(rec.entered), at: rec.entered.length, livesLeft: r.state.livesLeft });
      }
      setFeedback({ correct: rec.correct, sequence: rec.sequence, entered: rec.entered, order: prev.order });
      if (r.state.over && rec.correct) {
        // Recalled the longest sequence: a perfect run ends straight away.
        goTo('done', t);
        endGame(r.state);
        return;
      }
      endAfterFeedback.current = r.state.over;
      feedbackMs.current = rec.correct ? FEEDBACK_OK_MS : FEEDBACK_WRONG_MS;
      goTo('feedback', t);
    },
    [endGame, fmt, goTo, log, now],
  );

  // Digits mode: number keys (top row or numpad) answer.
  useEffect(() => {
    if (status !== 'running' || settings.mode !== 'digits') return;
    const onKey = (e: KeyboardEvent) => {
      if (e.repeat || e.ctrlKey || e.metaKey || e.altKey) return;
      const target = e.target as HTMLElement | null;
      if (target?.closest('input, select, textarea')) return;
      if (!/^[0-9]$/.test(e.key)) return;
      e.preventDefault();
      onPick(Number(e.key));
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [status, settings.mode, onPick]);

  return (
    <Board
      state={state}
      grid={settings.grid}
      started={status !== 'idle'}
      won={status === 'finished'}
      phase={phase}
      litIndex={lit}
      tap={tap}
      feedback={feedback}
      onPick={onPick}
    />
  );
}
