import { useCallback, useEffect, useRef, useState } from 'react';
import type { GameProps } from '../../core/games/types';
import { usePausableClock } from '../../core/session/usePausableClock';
import { useSpeech, type SpeechStatus } from '../listenback/speech';
import { Board, type Phase } from './Board';
import { answer, createGame, currentTrial, isOver, spokenText, summarize, type Answer, type Side, type SoundAlikeState } from './engine';
import { speedOf, type SoundAlikeSettings } from './settings';
import './soundalike.css';

/** The two choices show this long before the syllable is spoken. */
const LEAD_MS = 800;
const FEEDBACK_OK_MS = 700;
/** Longer after a mistake: the syllable is spoken again next to the right answer. */
const FEEDBACK_WRONG_MS = 1700;
const TICK_MS = 25;

const KEYS: Record<string, Side> = { ArrowLeft: 'a', ArrowRight: 'b', '1': 'a', '2': 'b' };

export function SoundAlikeGame({ settings, status, log, setStats, finish }: GameProps<SoundAlikeSettings>) {
  const [state, setState] = useState(() => createGame(settings));
  const [phase, setPhase] = useState<Phase>('lead');
  const [last, setLast] = useState<Answer | null>(null);
  /** Goes up each time something is spoken, so the speaker's pulse restarts. */
  const [spoken, setSpoken] = useState(0);
  const speech = useSpeech();
  const { speak, cancel } = speech;
  const voiceRef = useRef<SpeechStatus>(speech.status);
  voiceRef.current = speech.status;
  const stateRef = useRef<SoundAlikeState>(state);
  const phaseRef = useRef<Phase>('lead');
  const statusRef = useRef(status);
  statusRef.current = status;
  const now = usePausableClock(status);
  /** Start of the current phase on the pausable clock (null before Start). */
  const phaseStart = useRef<number | null>(null);
  const feedbackMs = useRef(FEEDBACK_OK_MS);
  const loggedNoVoice = useRef(false);
  const rate = speedOf(settings.speed).rate;

  const goTo = useCallback((p: Phase, at: number) => {
    phaseRef.current = p;
    phaseStart.current = at;
    setPhase(p);
  }, []);

  const say = useCallback(
    (syllable: string) => {
      speak(spokenText(syllable), rate);
      setSpoken((n) => n + 1);
    },
    [speak, rate],
  );

  useEffect(() => {
    if (status === 'running' && phaseStart.current == null) {
      phaseStart.current = now();
      log('round_started', { trials: settings.trials, pairs: settings.pairs, speed: settings.speed });
    }
  }, [status, now, log, settings.trials, settings.pairs, settings.speed]);

  // Silence on pause, stop or finish. A trial paused before its answer starts over, so its syllable is heard again.
  useEffect(() => {
    if (status === 'running') return;
    cancel();
    if (status === 'paused' && phaseRef.current === 'listen') goTo('lead', now());
  }, [status, cancel, goTo, now]);

  useEffect(() => {
    if (status === 'running' && speech.status === 'none' && !loggedNoVoice.current) {
      loggedNoVoice.current = true;
      log('no_voice');
    }
  }, [status, speech.status, log]);

  const endGame = useCallback(() => {
    const s = summarize(stateRef.current.answers);
    log('game_over', { correct: s.correct, trials: s.answered, accuracy: s.accuracy, hardest: s.hardest?.pair ?? '' });
    finish({
      result: 'won',
      stats: {
        correct: s.correct,
        trials: s.answered,
        accuracy: s.accuracy,
        medianRtMs: s.correct ? s.medianRtMs : '—',
        bestStreak: s.bestStreak,
        rightEasy: s.right.easy,
        rightMedium: s.right.medium,
        rightHard: s.right.hard,
        hardestPair: s.hardest?.pair ?? '—',
      },
    });
  }, [finish, log]);

  // lead → listen → feedback → lead …, on the pausable clock.
  useEffect(() => {
    if (status !== 'running') return;
    const tick = () => {
      if (phaseStart.current == null) return;
      const t = now();
      if (phaseRef.current === 'lead') {
        // Hold the first trial until the voice is ready (or forever, with no voice: the board explains why).
        if (voiceRef.current !== 'ready') phaseStart.current = t;
        else if (t - phaseStart.current >= LEAD_MS) {
          const trial = currentTrial(stateRef.current);
          if (!trial) return;
          say(trial.pair[trial.side]);
          goTo('listen', t);
        }
      } else if (phaseRef.current === 'feedback' && t - phaseStart.current >= feedbackMs.current) {
        if (isOver(stateRef.current)) {
          goTo('done', t);
          endGame();
        } else {
          setLast(null);
          goTo('lead', t);
        }
      }
    };
    tick();
    const id = window.setInterval(tick, TICK_MS);
    return () => window.clearInterval(id);
  }, [status, now, goTo, say, endGame]);

  useEffect(() => {
    const s = summarize(state.answers);
    setStats([
      { key: 'trial', label: 'Trial', value: `${last ? last.trial : Math.min(state.answers.length + 1, state.trials.length)}/${state.trials.length}` },
      { key: 'correct', label: 'Right', value: s.correct },
      { key: 'accuracy', label: 'Accuracy', value: s.answered ? `${s.accuracy}%` : '—' },
      { key: 'streak', label: 'Best streak', value: s.bestStreak },
    ]);
  }, [state, last, setStats]);

  const onAnswer = useCallback(
    (side: Side) => {
      if (statusRef.current !== 'running' || phaseRef.current !== 'listen' || phaseStart.current == null) return;
      const t = now();
      const r = answer(stateRef.current, side, t - phaseStart.current);
      if (!r.answer) return;
      stateRef.current = r.state;
      setState(r.state);
      setLast(r.answer);
      log('answer', { ...r.answer });
      feedbackMs.current = r.answer.correct ? FEEDBACK_OK_MS : FEEDBACK_WRONG_MS;
      goTo('feedback', t);
      if (!r.answer.correct) say(r.answer.heard);
    },
    [goTo, log, now, say],
  );

  useEffect(() => {
    if (status !== 'running') return;
    const onKey = (e: KeyboardEvent) => {
      if (e.repeat || e.ctrlKey || e.metaKey || e.altKey || !(e.key in KEYS)) return;
      if ((e.target as HTMLElement | null)?.closest('input, select, textarea')) return;
      e.preventDefault();
      onAnswer(KEYS[e.key]);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [status, onAnswer]);

  // During feedback and at the end the trial just answered stays on screen.
  const trial = last ? state.trials[last.trial - 1] : currentTrial(state);
  return (
    <Board
      state={state}
      trial={trial}
      last={last}
      phase={phase}
      started={status !== 'idle' && status !== 'stopped'}
      won={status === 'finished'}
      voice={speech.status}
      spoken={spoken}
      onAnswer={onAnswer}
    />
  );
}
