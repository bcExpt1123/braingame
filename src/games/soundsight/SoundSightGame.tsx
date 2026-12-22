import { useCallback, useEffect, useRef, useState } from 'react';
import type { GameProps } from '../../core/games/types';
import { usePausableClock } from '../../core/session/usePausableClock';
import { useSpeech } from '../listenback/speech';
import { Board, type Phase } from './Board';
import { buildTrials, lookName, respond, summarize, type Response } from './engine';
import { speedBonus } from './score';
import type { SoundSightSettings } from './settings';
import './soundsight.css';

/** From the cue being spoken to the card appearing. */
const LEAD_MS = 900;
const FEEDBACK_MS = 1000;
const TICK_MS = 20;

export function SoundSightGame({ settings, status, log, setStats, finish }: GameProps<SoundSightSettings>) {
  const [trials] = useState(() => buildTrials(settings));
  const [n, setN] = useState(1);
  const [phase, setPhaseRaw] = useState<Phase>('idle');
  const [responses, setResponses] = useState<Response[]>([]);
  const [timeLeft, setTimeLeft] = useState(1);
  const speech = useSpeech();
  const { speak, cancel } = speech;
  const now = usePausableClock(status);
  const limitMs = settings.limitS * 1000;
  const r = useRef({ phase: 'idle' as Phase, i: 0, since: 0, responses: [] as Response[], bonus: 0, needSpeak: false });

  const setPhase = useCallback(
    (p: Phase) => {
      r.current.phase = p;
      r.current.since = now();
      setPhaseRaw(p);
    },
    [now],
  );

  const voiceReady = speech.status !== 'checking';
  const startTrial = useCallback(
    (i: number) => {
      const t = trials[i];
      r.current.i = i;
      setN(i + 1);
      setTimeLeft(1);
      setPhase('lead');
      if (speech.status === 'ready') speak(t.cue, 1);
      log('card_shown', { n: i + 1, cue: t.cue, printed: t.printed, card: lookName(t.card) });
    },
    [trials, setPhase, speak, speech.status, log],
  );

  // Start once the voice check is over; log when there is no voice.
  useEffect(() => {
    if (status !== 'running' || !voiceReady || r.current.phase !== 'idle') return;
    if (speech.status === 'none') log('no_voice');
    startTrial(0);
  }, [status, voiceReady, speech.status, startTrial, log]);

  // A pause during the lead hides the cue's timing, so say it again on resume.
  useEffect(() => {
    if (status === 'paused') {
      cancel();
      if (r.current.phase === 'lead') r.current.needSpeak = true;
    } else if (status === 'running' && r.current.needSpeak) {
      r.current.needSpeak = false;
      r.current.since = now();
      if (speech.status === 'ready') speak(trials[r.current.i].cue, 1);
    } else if (status === 'stopped' || status === 'finished') cancel();
  }, [status, cancel, now, speak, speech.status, trials]);

  const answer = useCallback(
    (picked: number | null) => {
      const cur = r.current;
      if (cur.phase !== 'card') return;
      const t = trials[cur.i];
      const rt = picked == null ? null : now() - cur.since;
      const res = respond(t, picked, rt);
      if (res.result === 'right' && res.rtMs != null) cur.bonus += speedBonus(res.rtMs, settings.limitS);
      cur.responses = [...cur.responses, res];
      setResponses(cur.responses);
      log('answer', {
        n: cur.i + 1,
        cue: t.cue,
        conflict: t.conflict,
        result: res.result,
        picked: picked == null ? null : lookName(t.options[picked]),
        right: lookName(t.options[t.answer]),
        lure: res.lure,
        rtMs: res.rtMs,
      });
      setPhase('feedback');
    },
    [trials, now, settings.limitS, log, setPhase],
  );

  useEffect(() => {
    if (status !== 'running') return;
    const id = window.setInterval(() => {
      const cur = r.current;
      const t = now() - cur.since;
      if (cur.phase === 'lead' && t >= LEAD_MS) setPhase('card');
      else if (cur.phase === 'card') {
        setTimeLeft(Math.max(0, 1 - t / limitMs));
        if (t >= limitMs) answer(null);
      } else if (cur.phase === 'feedback' && t >= FEEDBACK_MS) {
        if (cur.i + 1 >= trials.length) {
          const s = summarize(trials, cur.responses);
          setPhase('done');
          log('game_over', { right: s.right, answered: s.answered, conflictAccuracy: s.conflictAccuracy, sameAccuracy: s.sameAccuracy });
          finish({
            result: 'won',
            stats: {
              right: s.right,
              wrong: s.wrong,
              timeouts: s.timeouts,
              speedBonus: cur.bonus,
              accuracy: `${s.accuracy}%`,
              sameAccuracy: s.sameAccuracy == null ? '—' : `${s.sameAccuracy}%`,
              conflictAccuracy: s.conflictAccuracy == null ? '—' : `${s.conflictAccuracy}%`,
              lurePicks: s.lurePicks,
              medianRtMs: s.right ? s.medianRtMs : '—',
            },
          });
        } else startTrial(cur.i + 1);
      }
    }, TICK_MS);
    return () => window.clearInterval(id);
  }, [status, now, limitMs, answer, setPhase, startTrial, trials, log, finish]);

  const onPick = useCallback((i: number) => status === 'running' && answer(i), [status, answer]);
  const onRepeat = useCallback(() => {
    if (status === 'running' && r.current.phase === 'card' && speech.status === 'ready') {
      speak(trials[r.current.i].cue, 1);
      log('repeat', { n: r.current.i + 1 });
    }
  }, [status, speak, speech.status, trials, log]);

  useEffect(() => {
    if (status !== 'running') return;
    const onKey = (e: KeyboardEvent) => {
      if (e.repeat || e.ctrlKey || e.metaKey || e.altKey) return;
      if (e.target instanceof Element && e.target.closest('input, select, textarea')) return;
      if (e.key.toLowerCase() === 'r') {
        e.preventDefault();
        onRepeat();
        return;
      }
      const k = Number(e.key);
      if (!Number.isInteger(k) || k < 1 || k > 4) return;
      e.preventDefault();
      onPick(k - 1);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [status, onPick, onRepeat]);

  useEffect(() => {
    const s = summarize(trials, responses);
    setStats([
      { key: 'card', label: 'Card', value: `${n} / ${trials.length}` },
      { key: 'right', label: 'Right', value: s.right },
      { key: 'errors', label: 'Errors', value: s.wrong + s.timeouts },
    ]);
  }, [responses, n, trials, setStats]);

  const done = phase === 'done';
  return (
    <Board
      phase={status === 'idle' ? 'idle' : phase}
      trial={trials[n - 1]}
      n={n}
      trials={trials.length}
      voice={speech.status}
      timeLeft={timeLeft}
      last={responses[responses.length - 1] ?? null}
      responses={responses}
      summary={done ? summarize(trials, responses) : null}
      onPick={onPick}
      onRepeat={onRepeat}
    />
  );
}
