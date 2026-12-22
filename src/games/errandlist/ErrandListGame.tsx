import { useCallback, useEffect, useRef, useState } from 'react';
import type { GameProps } from '../../core/games/types';
import { hasSpeechApi, useSpeech } from '../listenback/speech';
import { Board, type Phase } from './Board';
import { itemName, makeErrands, makeShelf, readMs, rightSteps, sentence, summarize, type Item, type RoundResult } from './engine';
import { stepPoints } from './score';
import { ROUNDS, type ErrandListSettings } from './settings';
import './errandlist.css';

const LEAD_MS = 600;
const FEEDBACK_MS = 2600;
/** Upper bound for a spoken list, in case the browser never reports the end. */
const speakCapMs = (text: string) => 2000 + text.split(' ').length * 650;

interface Deal {
  shelf: Item[];
  errands: number[];
  text: string;
}
const deal = (s: ErrandListSettings): Deal => {
  const shelf = makeShelf(s.shelf);
  const errands = makeErrands(shelf, s.length);
  return { shelf, errands, text: sentence(shelf, errands) };
};

export function ErrandListGame({ settings, status, log, setStats, finish }: GameProps<ErrandListSettings>) {
  const speech = useSpeech();
  const { speak, cancel } = speech;
  const wantVoice = settings.mode === 'voice';
  const asText = !wantVoice || speech.status === 'none';
  const [phase, setPhaseRaw] = useState<Phase>('idle');
  const [round, setRound] = useState(1);
  const [d, setD] = useState<Deal>(() => deal(settings));
  const [given, setGiven] = useState<number[]>([]);
  const [results, setResults] = useState<RoundResult[]>([]);
  const r = useRef({ phase: 'idle' as Phase, d, given: [] as number[], round: 1, results: [] as RoundResult[], redo: false, asText });
  r.current.asText = asText;
  const timers = useRef<number[]>([]);

  const setPhase = (p: Phase) => {
    r.current.phase = p;
    setPhaseRaw(p);
  };
  const later = (ms: number, fn: () => void) => timers.current.push(window.setTimeout(fn, ms));
  const clearTimers = () => {
    timers.current.forEach((t) => window.clearTimeout(t));
    timers.current = [];
  };

  /** Speaks the list (the shelf stays in view), or shows it as text for a while; then the answer opens. */
  const present = useCallback(() => {
    clearTimers();
    const cur = r.current;
    cur.given = [];
    setGiven([]);
    setPhase('listen');
    const open = () => {
      if (r.current.phase === 'listen') setPhase('answer');
    };
    if (cur.asText) {
      later(readMs(cur.d.errands.length), open);
      return;
    }
    later(LEAD_MS, () => {
      speak(cur.d.text, 0.95);
      const started = performance.now();
      const poll = () => {
        const busy = hasSpeechApi() && (window.speechSynthesis.speaking || window.speechSynthesis.pending);
        // Done when the voice falls silent after it has started, or after a generous cap.
        if ((!busy && performance.now() - started > 400) || performance.now() - started > speakCapMs(cur.d.text)) later(350, open);
        else later(100, poll);
      };
      later(300, poll);
    });
  }, [speak]);

  const newList = useCallback(() => {
    const cur = r.current;
    cur.d = deal(settings);
    setD(cur.d);
    log('list_started', { round: cur.round, length: cur.d.errands.length, shelf: cur.d.shelf.length });
    present();
  }, [settings, log, present]);

  const afterFeedback = useCallback(() => {
    const cur = r.current;
    if (cur.round >= ROUNDS) {
      const s = summarize(cur.results);
      setPhase('done');
      log('game_over', { right: s.right, steps: s.steps, perfect: s.perfect });
      finish({ result: 'won', stats: { right: s.right, steps: s.steps, accuracy: `${s.accuracy}%`, perfect: s.perfect } });
      return;
    }
    cur.round += 1;
    setRound(cur.round);
    newList();
  }, [log, finish, newList]);

  useEffect(() => {
    const cur = r.current;
    if (status === 'running' && cur.phase === 'idle') {
      if (wantVoice && speech.status === 'checking') return;
      if (wantVoice && speech.status === 'none') log('no_voice');
      log('list_started', { round: 1, length: cur.d.errands.length, shelf: cur.d.shelf.length });
      present();
    } else if (status === 'paused' && (cur.phase === 'listen' || cur.phase === 'feedback')) {
      clearTimers();
      cancel();
      cur.redo = true;
    } else if (status === 'running' && cur.redo) {
      cur.redo = false;
      if (cur.phase === 'feedback') afterFeedback();
      else newList();
    } else if (status === 'stopped' || status === 'finished') cancel();
  }, [status, wantVoice, speech.status, present, newList, afterFeedback, cancel, log]);

  useEffect(() => () => clearTimers(), []);

  const onItem = useCallback(
    (i: number) => {
      const cur = r.current;
      if (status !== 'running' || cur.phase !== 'answer' || cur.given.includes(i)) return;
      cur.given = [...cur.given, i];
      setGiven(cur.given);
      if (cur.given.length < cur.d.errands.length) return;
      const right = rightSteps(cur.d.errands, cur.given);
      cur.results = [...cur.results, { round: cur.round, length: cur.d.errands.length, right }];
      setResults(cur.results);
      log('answer', {
        round: cur.round,
        length: cur.d.errands.length,
        right,
        asked: cur.d.errands.map((e) => itemName(cur.d.shelf[e])).join(', '),
        picked: cur.given.map((e) => itemName(cur.d.shelf[e])).join(', '),
      });
      setPhase('feedback');
      later(FEEDBACK_MS, afterFeedback);
    },
    [status, log, afterFeedback],
  );

  const onUndo = useCallback(() => {
    const cur = r.current;
    if (status !== 'running' || cur.phase !== 'answer' || !cur.given.length) return;
    cur.given = cur.given.slice(0, -1);
    setGiven(cur.given);
  }, [status]);

  useEffect(() => {
    if (status !== 'running') return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== 'Backspace' || e.repeat) return;
      if (e.target instanceof Element && e.target.closest('input, select, textarea')) return;
      e.preventDefault();
      onUndo();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [status, onUndo]);

  useEffect(() => {
    setStats([
      { key: 'round', label: 'List', value: `${Math.min(round, ROUNDS)} / ${ROUNDS}` },
      { key: 'right', label: 'Steps right', value: results.reduce((a, x) => a + x.right, 0) },
      { key: 'points', label: 'Points', value: results.reduce((a, x) => a + x.right * stepPoints(x.length), 0) },
    ]);
  }, [round, results, setStats]);

  return (
    <Board
      phase={status === 'idle' ? 'idle' : phase}
      round={round}
      rounds={ROUNDS}
      shelf={d.shelf}
      errands={d.errands}
      text={d.text}
      asText={asText}
      voice={speech.status}
      wantVoice={wantVoice}
      given={given}
      results={results}
      summary={phase === 'done' ? summarize(results) : null}
      onItem={onItem}
      onUndo={onUndo}
    />
  );
}
