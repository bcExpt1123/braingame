import { useCallback, useEffect, useRef, useState } from 'react';
import type { GameProps } from '../../core/games/types';
import { drawBlankWith, drawRings } from '../ripplesweeps/draw';
import { Board, type Phase } from './Board';
import { makeRound, nextLength, PALETTES, patternName, placedRight, SPACINGS, summarize, type Round, type RoundResult } from './engine';
import { placePoints } from './score';
import { speedOf, type SweepOrderSettings } from './settings';
import './sweeporder.css';

const READY_MS = 800;
/** Neutral blank between patterns: the mean of a mid-grey pair, so no palette is hinted. */
const BLANK: readonly [string, string] = ['#3b4250', '#d5d9e0'];

export function SweepOrderGame({ settings, status, log, setStats, finish }: GameProps<SweepOrderSettings>) {
  const { showMs, gapMs } = speedOf(settings.speed);
  const [round, setRound] = useState<Round>(() => makeRound(settings.length));
  const [phase, setPhaseRaw] = useState<Phase>('idle');
  const [n, setN] = useState(1);
  const [showing, setShowing] = useState(-1);
  const [order, setOrder] = useState<number[]>([]);
  const [results, setResults] = useState<RoundResult[]>([]);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const r = useRef({ phase: 'idle' as Phase, at: 0, round, n: 1, length: settings.length, order: [] as number[], results: [] as RoundResult[], points: 0 });

  const setPhase = useCallback((p: Phase) => {
    r.current.phase = p;
    r.current.at = performance.now();
    setPhaseRaw(p);
  }, []);

  const logRound = useCallback(
    (rd: Round, num: number) => log('round_started', { n: num, length: rd.sequence.length, sequence: rd.sequence.map(patternName) }),
    [log],
  );

  // Pausing during the show deals a new sequence (the same one would be seen twice) and replays on resume.
  useEffect(() => {
    const cur = r.current;
    if (status === 'running') {
      if (cur.phase === 'idle') logRound(cur.round, 1);
      if (cur.phase === 'idle' || cur.phase === 'hold') {
        setShowing(-1);
        setPhase('ready');
      }
    } else if (status === 'paused' && (cur.phase === 'ready' || cur.phase === 'show')) {
      cur.round = makeRound(cur.length);
      setRound(cur.round);
      logRound(cur.round, cur.n);
      setPhase('hold');
    }
  }, [status, setPhase, logRound]);

  // Frame loop for the show: draws the current pattern or the blank, and moves on.
  useEffect(() => {
    if (status !== 'running' || (phase !== 'ready' && phase !== 'show')) return;
    let raf = 0;
    const tick = () => {
      const cur = r.current;
      const c = canvasRef.current;
      const t = performance.now() - cur.at;
      if (cur.phase === 'ready') {
        if (c) drawBlankWith(c, BLANK);
        if (t >= READY_MS) {
          setPhase('show');
          setShowing(0);
        }
      } else if (cur.phase === 'show') {
        const slot = showMs + gapMs;
        const i = Math.floor(t / slot);
        const within = t - i * slot;
        const len = cur.round.sequence.length;
        if (i >= len) {
          setPhase('answer');
          return;
        }
        setShowing(i);
        if (c) {
          if (within < showMs) {
            const p = cur.round.sequence[i];
            drawRings(c, PALETTES[p.palette].colors, p.dir, within, SPACINGS[p.spacing]);
          } else drawBlankWith(c, BLANK);
        }
      }
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [status, phase, showMs, gapMs, setPhase]);

  const putOrder = (next: number[]) => {
    r.current.order = next;
    setOrder(next);
  };

  const onTile = useCallback(
    (seq: number) => {
      const cur = r.current;
      if (status !== 'running' || cur.phase !== 'answer' || cur.order.includes(seq) || cur.order.length >= cur.round.sequence.length) return;
      putOrder([...cur.order, seq]);
    },
    [status],
  );

  const onSlot = useCallback(
    (slot: number) => {
      const cur = r.current;
      if (status !== 'running' || cur.phase !== 'answer' || slot >= cur.order.length) return;
      putOrder(cur.order.filter((_, i) => i !== slot));
    },
    [status],
  );

  const onCheck = useCallback(() => {
    const cur = r.current;
    const len = cur.round.sequence.length;
    if (status !== 'running' || cur.phase !== 'answer' || cur.order.length < len) return;
    const right = placedRight(cur.order);
    const res: RoundResult = { n: cur.n, length: len, right, perfect: right === len };
    cur.points += right * placePoints(len);
    cur.results = [...cur.results, res];
    setResults(cur.results);
    log('answer', { n: cur.n, length: len, right, order: cur.order.map((i) => i + 1) });
    cur.length = nextLength(len, right, settings.adaptive);
    setPhase('feedback');
  }, [status, log, settings.adaptive, setPhase]);

  const onNext = useCallback(() => {
    const cur = r.current;
    if (status !== 'running' || cur.phase !== 'feedback') return;
    if (cur.n >= settings.rounds) {
      const s = summarize(cur.results, cur.length);
      setPhase('done');
      log('game_over', { placedRight: s.placedRight, placed: s.placed, perfect: s.perfect, longest: s.longest });
      finish({
        result: 'won',
        stats: { points: cur.points, placedRight: s.placedRight, placed: s.placed, perfect: s.perfect, longest: s.longest || '—', finalLength: s.finalLength },
      });
      return;
    }
    cur.n += 1;
    cur.round = makeRound(cur.length);
    setN(cur.n);
    setRound(cur.round);
    putOrder([]);
    setShowing(-1);
    logRound(cur.round, cur.n);
    setPhase('ready');
  }, [status, settings.rounds, log, finish, setPhase, logRound]);

  useEffect(() => {
    if (status !== 'running') return;
    const onKey = (e: KeyboardEvent) => {
      if (e.repeat || e.ctrlKey || e.metaKey || e.altKey) return;
      if (e.target instanceof Element && e.target.closest('input, select, textarea')) return;
      // Enter on a focused button is that button's own click.
      if (e.key === 'Enter' && e.target instanceof Element && e.target.closest('button')) return;
      const cur = r.current;
      if (e.key === 'Enter') {
        e.preventDefault();
        if (cur.phase === 'answer') onCheck();
        else if (cur.phase === 'feedback') onNext();
      } else if (e.key === 'Backspace' && cur.phase === 'answer' && cur.order.length) {
        e.preventDefault();
        onSlot(cur.order.length - 1);
      } else if (cur.phase === 'answer') {
        const k = Number(e.key);
        if (!Number.isInteger(k) || k < 1 || k > cur.round.tiles.length) return;
        e.preventDefault();
        onTile(cur.round.tiles[k - 1]);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [status, onCheck, onNext, onSlot, onTile]);

  useEffect(() => {
    setStats([
      { key: 'round', label: 'Round', value: `${Math.min(n, settings.rounds)} / ${settings.rounds}` },
      { key: 'length', label: 'Length', value: round.sequence.length },
      { key: 'placed', label: 'Placed right', value: results.reduce((a, x) => a + x.right, 0) },
    ]);
  }, [n, round, results, setStats, settings.rounds]);

  const done = phase === 'done';
  return (
    <Board
      phase={status === 'idle' ? 'idle' : phase}
      round={round}
      n={n}
      rounds={settings.rounds}
      showing={showing}
      order={order}
      results={results}
      summary={done ? summarize(results, r.current.length) : null}
      canvasRef={canvasRef}
      onTile={onTile}
      onSlot={onSlot}
      onCheck={onCheck}
      onNext={onNext}
    />
  );
}
