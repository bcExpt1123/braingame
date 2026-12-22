import { useCallback, useEffect, useRef, useState } from 'react';
import type { GameProps } from '../../core/games/types';
import { usePausableClock } from '../../core/session/usePausableClock';
import { Board, type Phase } from './Board';
import { answer as answerQuestion, createGame, currentPosition, summarize, totalQuestions, type Answer, type ConvQuizState } from './engine';
import type { ConvQuizSettings, ShowMode } from './settings';
import { speakLines, speechSupported, warmUpVoices } from './speech';
import './convquiz.css';

export function ConvQuizGame({ settings, status, log, setStats, finish }: GameProps<ConvQuizSettings>) {
  const [state, setState] = useState(() => createGame(settings));
  // Without speech synthesis the audio modes fall back to reading.
  // It also falls back if the device has the speech API but nothing gets spoken (no voices installed).
  const [mode, setMode] = useState<ShowMode>(() => (settings.show !== 'text' && !speechSupported() ? 'text' : settings.show));
  const noSpeech = mode !== settings.show;
  const [phase, setPhase] = useState<Phase>('listen');
  const [conv, setConv] = useState(0);
  const [last, setLast] = useState<Answer | null>(null);
  /** Line being spoken (audio modes), -1 before the first. */
  const [spoken, setSpoken] = useState(-1);
  const [audioDone, setAudioDone] = useState(false);
  /** Furthest line heard in this conversation, so a replay doesn't hide lines already shown. */
  const [heard, setHeard] = useState(-1);
  const stateRef = useRef<ConvQuizState>(state);
  const phaseRef = useRef<Phase>('listen');
  const convRef = useRef(0);
  const spokenRef = useRef(-1);
  const statusRef = useRef(status);
  statusRef.current = status;
  const now = usePausableClock(status);
  const phaseStart = useRef(0);
  const started = useRef(false);
  const stopSpeech = useRef<(() => void) | null>(null);
  const replays = useRef(0);
  const audio = mode !== 'text';

  const goTo = useCallback(
    (p: Phase) => {
      phaseRef.current = p;
      phaseStart.current = now();
      setPhase(p);
    },
    [now],
  );

  const silence = useCallback(() => {
    stopSpeech.current?.();
    stopSpeech.current = null;
  }, []);

  const play = useCallback(
    (from: number) => {
      if (!audio) return;
      silence();
      const lines = stateRef.current.conversations[convRef.current]?.lines ?? [];
      setAudioDone(false);
      stopSpeech.current = speakLines(
        lines,
        Math.max(0, from),
        (i) => {
          spokenRef.current = i;
          setSpoken(i);
          setHeard((h) => Math.max(h, i));
        },
        () => {
          stopSpeech.current = null;
          if (spokenRef.current < 0) {
            // Not a single line started: this device can't speak after all.
            setMode('text');
            log('no_speech', { asked: settings.show });
            return;
          }
          spokenRef.current = lines.length;
          setSpoken(lines.length);
          setHeard(lines.length);
          setAudioDone(true);
        },
      );
    },
    [audio, silence, log, settings.show],
  );

  const startConversation = useCallback(
    (ci: number) => {
      const c = stateRef.current.conversations[ci];
      if (!c) return;
      convRef.current = ci;
      setConv(ci);
      spokenRef.current = -1;
      setSpoken(-1);
      setHeard(-1);
      setAudioDone(false);
      replays.current = 0;
      goTo('listen');
      log('conversation_started', { n: ci + 1, of: stateRef.current.conversations.length, title: c.title, level: c.level, lines: c.lines.length, mode });
      play(0);
    },
    [goTo, log, mode, play],
  );

  useEffect(() => {
    warmUpVoices();
  }, []);

  // First start; pausing stops the voice, and resuming replays from the line that was cut off.
  useEffect(() => {
    if (status === 'running') {
      if (!started.current) {
        started.current = true;
        if (noSpeech) log('no_speech', { asked: settings.show });
        startConversation(0);
      } else if (phaseRef.current === 'listen' && audio && !stopSpeech.current && spokenRef.current < (stateRef.current.conversations[convRef.current]?.lines.length ?? 0)) {
        play(spokenRef.current);
      }
    } else silence();
  }, [status, startConversation, play, silence, audio, noSpeech, log, settings.show]);

  useEffect(() => () => silence(), [silence]);

  useEffect(() => {
    const s = summarize(state);
    const pos = currentPosition(state);
    setStats([
      { key: 'conv', label: 'Conversation', value: `${Math.min(conv + 1, state.conversations.length)}/${state.conversations.length}` },
      // While an answer is shown, its question is the one on screen.
      { key: 'question', label: 'Question', value: `${Math.min(state.answers.length + (pos && !last ? 1 : 0), totalQuestions(state))}/${totalQuestions(state)}` },
      { key: 'correct', label: 'Right', value: s.correct },
    ]);
  }, [state, conv, last, setStats]);

  const toQuestions = useCallback(() => {
    if (statusRef.current !== 'running' || phaseRef.current !== 'listen') return;
    silence();
    log('to_questions', { n: convRef.current + 1, listenMs: Math.round(now() - phaseStart.current), replays: replays.current });
    goTo('question');
  }, [goTo, log, now, silence]);

  const replay = useCallback(() => {
    if (statusRef.current !== 'running' || phaseRef.current !== 'listen' || !audio) return;
    replays.current++;
    log('replay', { n: convRef.current + 1 });
    play(0);
  }, [audio, log, play]);

  const onAnswer = useCallback(
    (option: number) => {
      if (statusRef.current !== 'running' || phaseRef.current !== 'question') return;
      const prev = stateRef.current;
      const pos = currentPosition(prev);
      if (!pos) return;
      const r = answerQuestion(prev, option, now() - phaseStart.current);
      if (!r.answer) return;
      stateRef.current = r.state;
      setState(r.state);
      setLast(r.answer);
      const q = prev.conversations[pos.conversation].questions[pos.question];
      log('answer', {
        n: pos.conversation + 1,
        q: pos.question + 1,
        question: q.q,
        picked: q.options[option],
        right: q.options[q.answer],
        correct: r.answer.correct,
        rtMs: r.answer.rtMs,
      });
      goTo('feedback');
    },
    [goTo, log, now],
  );

  const onNext = useCallback(() => {
    if (statusRef.current !== 'running' || phaseRef.current !== 'feedback') return;
    const s = stateRef.current;
    setLast(null);
    if (s.over) {
      const sum = summarize(s);
      goTo('done');
      log('game_over', { correct: sum.correct, questions: sum.questions, perfect: sum.perfect });
      finish({
        result: 'won',
        stats: {
          correct: sum.correct,
          questions: sum.questions,
          accuracy: sum.accuracy,
          points: sum.points,
          perfectConversations: sum.perfect,
          medianRtMs: sum.correct ? sum.medianRtMs : '—',
          mode,
        },
      });
      return;
    }
    const pos = currentPosition(s);
    if (pos && pos.conversation !== convRef.current) startConversation(pos.conversation);
    else goTo('question');
  }, [finish, goTo, log, mode, startConversation]);

  // 1–4 answer; Enter or Space go on; R replays.
  useEffect(() => {
    if (status !== 'running') return;
    const onKey = (e: KeyboardEvent) => {
      if (e.repeat || e.ctrlKey || e.metaKey || e.altKey) return;
      const target = e.target as HTMLElement | null;
      if (target?.closest('input, select, textarea')) return;
      const p = phaseRef.current;
      if (/^[1-4]$/.test(e.key) && p === 'question') {
        e.preventDefault();
        onAnswer(Number(e.key) - 1);
      } else if (e.key === 'Enter' || e.key === ' ') {
        // The game's own focused buttons already react to Enter and Space; anywhere else (such as the
        // Start button that keeps focus after a click) the key means "go on" here.
        if (target?.closest('.cq-board button')) return;
        if (p === 'listen') {
          e.preventDefault();
          toQuestions();
        } else if (p === 'feedback') {
          e.preventDefault();
          onNext();
        }
      } else if (e.key.toLowerCase() === 'r' && p === 'listen' && audio) {
        e.preventDefault();
        replay();
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [status, onAnswer, toQuestions, onNext, replay, audio]);

  const won = status === 'finished';
  return (
    <Board
      state={state}
      conv={conv}
      phase={won ? 'done' : phase}
      mode={mode}
      noSpeech={noSpeech}
      spoken={spoken}
      heard={heard}
      audioDone={audioDone}
      last={last}
      started={status !== 'idle' && status !== 'stopped'}
      won={won}
      onToQuestions={toQuestions}
      onReplay={replay}
      onAnswer={onAnswer}
      onNext={onNext}
    />
  );
}
