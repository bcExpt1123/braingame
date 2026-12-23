import { useCallback, useEffect, useRef, useState } from 'react';
import type { GameProps } from '../../core/games/types';
import { useSpeech } from '../listenback/speech';
import { Board, type Phase } from './Board';
import { makeSeries, nextLength, rightCount, summarize, SYLLABLES, type RoundResult } from './engine';
import { itemPoints } from './score';
import { ROUNDS, speedOf, type SyllableChainSettings } from './settings';
import './syllablechain.css';

const LEAD_MS = 700;
const FEEDBACK_MS = 2200;
/** With no voice, how long each syllable stays on screen. */
const SHOW_MS = 550;

export function SyllableChainGame({ settings, status, log, setStats, finish }: GameProps<SyllableChainSettings>) {
  const pool = SYLLABLES[settings.set];
  const { gapMs } = speedOf(settings.speed);
  const speech = useSpeech();
  const { speak, cancel } = speech;
  const [phase, setPhaseRaw] = useState<Phase>('idle');
  const [round, setRound] = useState(1);
  const [series, setSeries] = useState<number[]>(() => makeSeries(settings.startLength, pool.length));
  const [heard, setHeard] = useState(0);
  const [beat, setBeat] = useState(0);
  const [given, setGiven] = useState<number[]>([]);
  const [results, setResults] = useState<RoundResult[]>([]);
  const r = useRef({ phase: 'idle' as Phase, series, given: [] as number[], round: 1, length: settings.startLength, results: [] as RoundResult[], points: 0, redo: false });
  const timers = useRef<number[]>([]);
  const voiceRef = useRef(speech.status);
  voiceRef.current = speech.status;

  const setPhase = (p: Phase) => {
    r.current.phase = p;
    setPhaseRaw(p);
  };
  const later = (ms: number, fn: () => void) => timers.current.push(window.setTimeout(fn, ms));
  const clearTimers = () => {
    timers.current.forEach((t) => window.clearTimeout(t));
    timers.current = [];
  };

  /** Says (or, with no voice, shows) each syllable in turn, then opens the cards. */
  const listen = useCallback(() => {
    clearTimers();
    const cur = r.current;
    cur.given = [];
    setGiven([]);
    setHeard(0);
    setPhase('listen');
    cur.series.forEach((s, i) => {
      later(LEAD_MS + i * gapMs, () => {
        if (voiceRef.current === 'ready') speak(pool[s].say, 0.95);
        setHeard(i + 1);
        setBeat(performance.now());
      });
    });
    const end = LEAD_MS + (cur.series.length - 1) * gapMs + Math.max(SHOW_MS, gapMs * 0.8);
    later(end, () => {
      setHeard(cur.series.length + 1);
      setPhase('answer');
    });
  }, [gapMs, pool, speak]);

  const newSeries = useCallback(() => {
    const cur = r.current;
    cur.series = makeSeries(cur.length, pool.length);
    setSeries(cur.series);
    log('series_started', { round: cur.round, length: cur.length });
    listen();
  }, [pool.length, log, listen]);

  const afterFeedback = useCallback(() => {
    const cur = r.current;
    if (cur.round >= ROUNDS) {
      const s = summarize(cur.results);
      setPhase('done');
      log('game_over', { right: s.right, items: s.items, perfect: s.perfect, span: s.span });
      finish({ result: 'won', stats: { points: cur.points, right: s.right, items: s.items, accuracy: `${s.accuracy}%`, perfect: s.perfect, span: s.span || '—' } });
      return;
    }
    const last = cur.results[cur.results.length - 1];
    cur.length = nextLength(cur.length, last.right);
    cur.round += 1;
    setRound(cur.round);
    newSeries();
  }, [log, finish, newSeries]);

  // Start once the voice check is over. Pause: a new series of the same length on resume (or, after feedback, the next one).
  useEffect(() => {
    const cur = r.current;
    if (status === 'running' && cur.phase === 'idle') {
      if (speech.status === 'checking') return;
      if (speech.status === 'none') log('no_voice');
      log('series_started', { round: 1, length: cur.length });
      listen();
    } else if (status === 'paused' && (cur.phase === 'listen' || cur.phase === 'feedback')) {
      clearTimers();
      cancel();
      cur.redo = true;
    } else if (status === 'running' && cur.redo) {
      cur.redo = false;
      if (cur.phase === 'feedback') afterFeedback();
      else newSeries();
    } else if (status === 'stopped' || status === 'finished') cancel();
  }, [status, speech.status, listen, newSeries, afterFeedback, cancel, log]);

  useEffect(() => () => clearTimers(), []);

  const onCard = useCallback(
    (i: number) => {
      const cur = r.current;
      if (status !== 'running' || cur.phase !== 'answer' || i < 0 || i >= pool.length) return;
      cur.given = [...cur.given, i];
      setGiven(cur.given);
      if (cur.given.length < cur.series.length) return;
      const right = rightCount(cur.series, cur.given);
      cur.points += right * itemPoints(cur.series.length);
      cur.results = [...cur.results, { round: cur.round, length: cur.series.length, right }];
      setResults(cur.results);
      log('answer', { round: cur.round, length: cur.series.length, right, series: cur.series.map((s) => pool[s].text).join(' '), given: cur.given.map((s) => pool[s].text).join(' ') });
      setPhase('feedback');
      later(FEEDBACK_MS, afterFeedback);
    },
    [status, pool, log, afterFeedback],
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
      if (e.repeat || e.ctrlKey || e.metaKey || e.altKey) return;
      if (e.target instanceof Element && e.target.closest('input, select, textarea')) return;
      if (e.key === 'Backspace') {
        e.preventDefault();
        onUndo();
        return;
      }
      const k = Number(e.key);
      if (!Number.isInteger(k) || k < 1 || k > pool.length) return;
      e.preventDefault();
      onCard(k - 1);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [status, pool.length, onCard, onUndo]);

  useEffect(() => {
    setStats([
      { key: 'round', label: 'Series', value: `${Math.min(round, ROUNDS)} / ${ROUNDS}` },
      { key: 'length', label: 'Length', value: series.length },
      { key: 'right', label: 'Right', value: results.reduce((a, x) => a + x.right, 0) },
    ]);
  }, [round, series, results, setStats]);

  return (
    <Board
      phase={status === 'idle' ? 'idle' : phase}
      round={round}
      rounds={ROUNDS}
      pool={pool}
      series={series}
      heard={heard}
      beat={beat}
      given={given}
      voice={speech.status}
      results={results}
      summary={phase === 'done' ? summarize(results) : null}
      onCard={onCard}
      onUndo={onUndo}
    />
  );
}
