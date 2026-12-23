import { useCallback, useEffect, useRef, useState } from 'react';
import type { GameProps } from '../../core/games/types';
import { audio, tick, tone } from '../beatkeeper/audio';
import { Board, type Phase } from './Board';
import { createMelody, eighthMs, judge, nextLength, SCALE, summarize, type Judgement, type Note, type RoundResult } from './engine';
import { BPM, ROUNDS, TOLERANCE_MS, type TapAlongSettings } from './settings';
import './tapalong.css';

/** Gives up on a turn that hasn't started after this long. */
const FIRST_TAP_MS = 6000;
/** After the first tap, the turn ends this long after the last note was due. */
const TAIL_MS = 1500;
const RESULT_MS = 2600;

export function TapAlongGame({ settings, status, log, setStats, finish }: GameProps<TapAlongSettings>) {
  const bpm = BPM[settings.tempo];
  const tol = TOLERANCE_MS[settings.tolerance];
  const [phase, setPhaseRaw] = useState<Phase>('idle');
  const [round, setRound] = useState(1);
  const [melody, setMelody] = useState<Note[]>(() => createMelody(settings.startLength, bpm));
  const [shown, setShown] = useState(0);
  const [pulse, setPulse] = useState(0);
  const [beat, setBeat] = useState(0);
  const [judgement, setJudgement] = useState<Judgement | null>(null);
  const [results, setResults] = useState<RoundResult[]>([]);
  const [noSound, setNoSound] = useState(false);
  const r = useRef({ phase: 'idle' as Phase, melody, taps: [] as number[], turnStart: 0, round: 1, length: settings.startLength, results: [] as RoundResult[], redo: false });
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

  /** Two count-in ticks, then the melody on the audio clock, with the dots filled in time. */
  const play = useCallback(() => {
    clearTimers();
    const cur = r.current;
    const quarter = eighthMs(bpm) * 2;
    cur.taps = [];
    setShown(0);
    setJudgement(null);
    setPhase('countin');
    setBeat(0);
    const lead = 350;
    for (let b = 1; b <= 2; b++) {
      tick(lead + (b - 1) * quarter);
      later(lead + (b - 1) * quarter, () => setBeat(b));
    }
    const start = lead + 2 * quarter;
    later(start, () => setPhase('play'));
    cur.melody.forEach((n, i) => {
      tone(SCALE[n.pitch], start + n.t, Math.min(420, n.steps * eighthMs(bpm) * 0.9));
      later(start + n.t, () => {
        setShown(i + 1);
        setPulse(performance.now());
      });
    });
    const last = cur.melody[cur.melody.length - 1];
    later(start + last.t + 600, () => {
      cur.turnStart = performance.now();
      setShown(0);
      setPhase('turn');
    });
  }, [bpm]);

  const newRound = useCallback(() => {
    const cur = r.current;
    cur.melody = createMelody(cur.length, bpm);
    setMelody(cur.melody);
    log('melody_played', { round: cur.round, length: cur.length });
    play();
  }, [bpm, log, play]);

  const afterResult = useCallback(() => {
    const cur = r.current;
    if (cur.round >= ROUNDS) {
      const s = summarize(cur.results);
      setPhase('done');
      const points = cur.results.reduce((a, x) => a + x.points, 0);
      log('game_over', { hits: s.hits, notes: s.notes, perfect: s.perfect, longest: s.longestPerfect, points });
      finish({
        result: 'won',
        stats: { points, hits: s.hits, notes: s.notes, accuracy: `${s.accuracy}%`, perfect: s.perfect, longestPerfect: s.longestPerfect || '—', medianErrMs: s.medianErrMs || '—' },
      });
      return;
    }
    const last = cur.results[cur.results.length - 1];
    cur.length = nextLength(cur.length, last?.hits ?? 0);
    cur.round += 1;
    setRound(cur.round);
    newRound();
  }, [log, finish, newRound]);

  const endTurn = useCallback(() => {
    const cur = r.current;
    if (cur.phase !== 'turn') return;
    const j = judge(cur.melody, cur.taps, tol);
    const res: RoundResult = { round: cur.round, length: cur.length, hits: j.hits, points: j.points, medianErrMs: j.medianErrMs };
    cur.results = [...cur.results, res];
    setResults(cur.results);
    setJudgement(j);
    setPhase('result');
    log('playback', {
      round: cur.round,
      length: cur.length,
      hits: j.hits,
      points: j.points,
      medianErrMs: j.medianErrMs,
      // The rhythm is logged only after the turn, so the session log can't give it away while it plays.
      rhythm: cur.melody.map((n) => n.steps).join(' '),
      errors: j.notes.map((n, i) => (n.tapT == null ? '—' : i === 0 ? '•' : n.hit ? `${n.errMs! > 0 ? '+' : ''}${n.errMs}` : 'x')).join(' '),
    });
    later(RESULT_MS, afterResult);
  }, [tol, log, afterResult]);

  // Start. Pause stops everything: on resume a new melody of the same length plays (or, after a result, the game goes on).
  useEffect(() => {
    const cur = r.current;
    if (status === 'running' && cur.phase === 'idle') {
      if (!audio()) setNoSound(true);
      log('melody_played', { round: 1, length: cur.length });
      play();
    } else if (status === 'paused' && cur.phase !== 'idle' && cur.phase !== 'done') {
      clearTimers();
      cur.redo = true;
    } else if (status === 'running' && cur.redo) {
      cur.redo = false;
      if (cur.phase === 'result') afterResult();
      else {
        log('melody_replaced', { round: cur.round });
        newRound();
      }
    }
  }, [status, newRound, log, afterResult, play]);

  useEffect(() => () => clearTimers(), []);

  useEffect(() => {
    if (status !== 'running' || phase !== 'turn') return;
    const id = window.setInterval(() => {
      const cur = r.current;
      const t = performance.now();
      const last = cur.melody[cur.melody.length - 1].t;
      if (cur.taps.length === 0 && t - cur.turnStart > FIRST_TAP_MS) endTurn();
      else if (cur.taps.length > 0 && t - cur.taps[0] > last + tol + TAIL_MS) endTurn();
    }, 50);
    return () => window.clearInterval(id);
  }, [status, phase, tol, endTurn]);

  const onTap = useCallback(() => {
    const cur = r.current;
    if (status !== 'running' || cur.phase !== 'turn' || cur.taps.length >= cur.melody.length) return;
    // Each tap plays the next note of the melody, so a right rhythm sounds like the melody again.
    const n = cur.melody[cur.taps.length];
    tone(SCALE[n.pitch], 0, 220);
    cur.taps = [...cur.taps, performance.now()];
    setShown(cur.taps.length);
    setPulse(performance.now());
    if (cur.taps.length >= cur.melody.length) later(150, endTurn);
  }, [status, endTurn]);

  useEffect(() => {
    if (status !== 'running') return;
    const onKey = (e: KeyboardEvent) => {
      if (e.repeat || e.ctrlKey || e.metaKey || e.altKey) return;
      if (e.key !== ' ' && e.key.toLowerCase() !== 'j') return;
      if (e.target instanceof Element && e.target.closest('input, select, textarea')) return;
      e.preventDefault();
      onTap();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [status, onTap]);

  useEffect(() => {
    const s = summarize(results);
    setStats([
      { key: 'round', label: 'Melody', value: `${Math.min(round, ROUNDS)} / ${ROUNDS}` },
      { key: 'length', label: 'Notes', value: melody.length },
      { key: 'points', label: 'Points', value: results.reduce((a, x) => a + x.points, 0) },
      { key: 'accuracy', label: 'In rhythm', value: s.notes ? `${s.accuracy}%` : '—' },
    ]);
  }, [results, round, melody, setStats]);

  return (
    <Board
      phase={status === 'idle' ? 'idle' : phase}
      round={round}
      rounds={ROUNDS}
      melody={melody}
      shown={shown}
      pulse={pulse}
      beat={beat}
      judgement={judgement}
      results={results}
      summary={phase === 'done' ? summarize(results) : null}
      noSound={noSound}
      onTap={onTap}
    />
  );
}
