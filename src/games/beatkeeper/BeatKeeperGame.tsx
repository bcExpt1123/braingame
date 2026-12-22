import { useCallback, useEffect, useRef, useState } from 'react';
import type { GameProps } from '../../core/games/types';
import { audio, PAD_FREQS, tick, tone } from './audio';
import { Board, type Phase } from './Board';
import { createPattern, eighthMs, judge, nextLength, summarize, type Judgement, type Note, type RoundResult, type Tap } from './engine';
import { BPM, ROUNDS, TOLERANCE_MS, type BeatKeeperSettings } from './settings';
import './beatkeeper.css';

/** Gives up on a playback that hasn't started after this long. */
const FIRST_TAP_MS = 6000;
/** After the first tap, the turn ends this long after the last note was due (plus the tolerance). */
const TAIL_MS = 1500;
const RESULT_MS = 2400;
const LIT_MS = 170;

export function BeatKeeperGame({ settings, status, log, setStats, finish }: GameProps<BeatKeeperSettings>) {
  const bpm = BPM[settings.tempo];
  const tol = TOLERANCE_MS[settings.tolerance];
  const [phase, setPhaseRaw] = useState<Phase>('idle');
  const [round, setRound] = useState(1);
  const [length, setLength] = useState(settings.startLength);
  const [lit, setLit] = useState<{ pad: number; key: number } | null>(null);
  const [beat, setBeat] = useState(0);
  const [taps, setTaps] = useState<Tap[]>([]);
  const [judgement, setJudgement] = useState<Judgement | null>(null);
  const [results, setResults] = useState<RoundResult[]>([]);
  const [noSound, setNoSound] = useState(false);
  const r = useRef({ phase: 'idle' as Phase, pattern: [] as Note[], taps: [] as Tap[], turnStart: 0, round: 1, length: settings.startLength, results: [] as RoundResult[], redo: false });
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
  const flash = useCallback((pad: number) => {
    setLit({ pad, key: performance.now() });
    later(LIT_MS, () => setLit((l) => (l?.pad === pad ? null : l)));
  }, []);

  /** Count-in, then the pattern with lights and tones. */
  const play = useCallback(() => {
    clearTimers();
    const cur = r.current;
    const quarter = eighthMs(bpm) * 2;
    setTaps([]);
    cur.taps = [];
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
    for (const n of cur.pattern) {
      tone(PAD_FREQS[n.pad], start + n.t);
      later(start + n.t, () => flash(n.pad));
    }
    const last = cur.pattern[cur.pattern.length - 1].t;
    later(start + last + 400, () => {
      cur.turnStart = performance.now();
      setPhase('turn');
    });
  }, [bpm, flash]);

  const newRound = useCallback(() => {
    const cur = r.current;
    cur.pattern = createPattern(cur.length, settings.pads, bpm);
    log('rhythm_played', { round: cur.round, length: cur.length, pattern: cur.pattern.map((n) => `${n.pad + 1}@${n.t}`).join(' ') });
    play();
  }, [settings.pads, bpm, log, play]);

  /** After a result: the next rhythm, or the end of the game. */
  const afterResult = useCallback(() => {
    const cur = r.current;
    if (cur.round >= ROUNDS) {
      const s = summarize(cur.results);
      setPhase('done');
      const points = cur.results.reduce((a, x) => a + x.points, 0);
      log('game_over', { hits: s.hits, notes: s.notes, perfect: s.perfect, points });
      finish({
        result: 'won',
        stats: { points, hits: s.hits, notes: s.notes, accuracy: `${s.accuracy}%`, perfect: s.perfect, longestPerfect: s.longestPerfect, medianErrMs: s.medianErrMs || '—' },
      });
      return;
    }
    const last = cur.results[cur.results.length - 1];
    cur.length = nextLength(cur.length, last?.hits ?? 0);
    cur.round += 1;
    setLength(cur.length);
    setRound(cur.round);
    newRound();
  }, [log, finish, newRound]);

  const endTurn = useCallback(() => {
    const cur = r.current;
    if (cur.phase !== 'turn') return;
    const j = judge(cur.pattern, cur.taps, tol);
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
      errors: j.notes.map((n) => (n.errMs == null ? '—' : n.hit ? `${n.errMs > 0 ? '+' : ''}${n.errMs}` : 'x')).join(' '),
    });
    later(RESULT_MS, afterResult);
  }, [tol, log, afterResult]);

  // Start. Pause stops everything: on resume a new rhythm of the same length plays (or, after a result, the game goes on).
  useEffect(() => {
    const cur = r.current;
    if (status === 'running' && cur.phase === 'idle') {
      if (!audio()) setNoSound(true);
      newRound();
    } else if (status === 'paused' && cur.phase !== 'idle' && cur.phase !== 'done') {
      clearTimers();
      setLit(null);
      cur.redo = true;
    } else if (status === 'running' && cur.redo) {
      cur.redo = false;
      if (cur.phase === 'result') afterResult();
      else {
        // A new rhythm of the same length: the same one again would be a second listen.
        log('rhythm_replayed', { round: cur.round });
        newRound();
      }
    }
  }, [status, newRound, log, afterResult]);

  useEffect(() => () => clearTimers(), []);

  // End of the turn: every note tapped, too long without a first tap, or well past the last note.
  useEffect(() => {
    if (status !== 'running' || phase !== 'turn') return;
    const id = window.setInterval(() => {
      const cur = r.current;
      const t = performance.now();
      const last = cur.pattern[cur.pattern.length - 1].t;
      if (cur.taps.length === 0 && t - cur.turnStart > FIRST_TAP_MS) endTurn();
      else if (cur.taps.length > 0 && t - cur.taps[0].t > last + tol + TAIL_MS) endTurn();
    }, 50);
    return () => window.clearInterval(id);
  }, [status, phase, tol, endTurn]);

  const onTap = useCallback(
    (pad: number) => {
      const cur = r.current;
      if (status !== 'running' || cur.phase !== 'turn' || pad >= settings.pads) return;
      tone(PAD_FREQS[pad]);
      flash(pad);
      cur.taps = [...cur.taps, { pad, t: performance.now() }];
      setTaps(cur.taps);
      if (cur.taps.length >= cur.pattern.length) later(120, endTurn);
    },
    [status, settings.pads, flash, endTurn],
  );

  useEffect(() => {
    if (status !== 'running') return;
    const onKey = (e: KeyboardEvent) => {
      if (e.repeat || e.ctrlKey || e.metaKey || e.altKey) return;
      const n = Number(e.key);
      if (!Number.isInteger(n) || n < 1 || n > settings.pads) return;
      if (e.target instanceof Element && e.target.closest('input, select, textarea')) return;
      e.preventDefault();
      onTap(n - 1);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [status, settings.pads, onTap]);

  useEffect(() => {
    const s = summarize(results);
    setStats([
      { key: 'round', label: 'Rhythm', value: `${Math.min(round, ROUNDS)} / ${ROUNDS}` },
      { key: 'length', label: 'Notes', value: length },
      { key: 'points', label: 'Points', value: results.reduce((a, x) => a + x.points, 0) },
      { key: 'accuracy', label: 'Hit', value: s.notes ? `${s.accuracy}%` : '—' },
    ]);
  }, [results, round, length, setStats]);

  return (
    <Board
      pads={settings.pads}
      phase={status === 'idle' ? 'idle' : phase}
      round={round}
      rounds={ROUNDS}
      length={length}
      lit={lit?.pad ?? null}
      litKey={lit?.key ?? 0}
      beat={beat}
      tapsSoFar={taps.length}
      judgement={judgement}
      results={results}
      summary={phase === 'done' ? summarize(results) : null}
      noSound={noSound}
      onTap={onTap}
    />
  );
}
