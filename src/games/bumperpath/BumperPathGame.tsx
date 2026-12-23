import { useCallback, useEffect, useRef, useState } from 'react';
import type { GameProps } from '../../core/games/types';
import { usePausableClock } from '../../core/session/usePausableClock';
import { Board, type Phase } from './Board';
import { judge, makeRound, portText, summarize, type Port, type Round, type RoundResult } from './engine';
import type { BumperPathSettings } from './settings';
import './bumperpath.css';

const TICK_MS = 30;

export function BumperPathGame({ settings, status, log, setStats, finish }: GameProps<BumperPathSettings>) {
  const [round, setRound] = useState<Round>(() => makeRound(settings.size, settings.bumpers));
  const [phase, setPhase] = useState<Phase>('hold');
  const [results, setResults] = useState<RoundResult[]>([]);
  const [previewLeft, setPreviewLeft] = useState(1);
  const now = usePausableClock(status);
  const r = useRef({ round, phase: 'hold' as Phase, phaseStart: 0, results: [] as RoundResult[], logged: false });
  const statusRef = useRef(status);
  statusRef.current = status;

  const goTo = useCallback(
    (p: Phase) => {
      r.current.phase = p;
      r.current.phaseStart = now();
      setPhase(p);
    },
    [now],
  );

  const logRound = useCallback(
    (rd: Round, n: number) => {
      const b = rd.board;
      log('board', {
        round: n,
        bumpers: b.cells.map((x, i) => (x ? `${x}${String.fromCharCode(97 + (i % b.size))}${Math.floor(i / b.size) + 1}` : '')).filter(Boolean).join(' '),
        entry: portText(rd.entry),
      });
    },
    [log],
  );

  useEffect(() => {
    const cur = r.current;
    if (status === 'running' && cur.phase === 'hold') {
      if (!cur.logged) {
        cur.logged = true;
        log('game_started', { size: settings.size, bumpers: settings.bumpers, previewMs: settings.previewMs, rounds: settings.rounds });
      }
      logRound(cur.round, 1);
      goTo('preview');
    }
  }, [status, log, logRound, goTo, settings.size, settings.bumpers, settings.previewMs, settings.rounds]);

  // The look time, on the pausable clock so a pause freezes it.
  useEffect(() => {
    if (status !== 'running' || phase !== 'preview') return;
    const id = window.setInterval(() => {
      const cur = r.current;
      const left = 1 - (now() - cur.phaseStart) / settings.previewMs;
      setPreviewLeft(Math.max(0, left));
      if (left <= 0 && cur.phase === 'preview') goTo('answer');
    }, TICK_MS);
    return () => window.clearInterval(id);
  }, [status, phase, now, goTo, settings.previewMs]);

  const onPick = useCallback(
    (p: Port) => {
      const cur = r.current;
      if (statusRef.current !== 'running' || cur.phase !== 'answer') return;
      const res = judge(cur.round, p, settings.bumpers, now() - cur.phaseStart);
      cur.results = [...cur.results, res];
      setResults(cur.results);
      log('answer', {
        round: cur.results.length,
        entry: portText(cur.round.entry),
        exit: portText(cur.round.trace.exit),
        answer: portText(p),
        correct: res.correct,
        bounces: res.bounces,
        rtMs: res.rtMs,
        points: res.points,
      });
      goTo('reveal');
    },
    [goTo, log, now, settings.bumpers],
  );

  const onNext = useCallback(() => {
    const cur = r.current;
    if (statusRef.current !== 'running' || cur.phase !== 'reveal') return;
    if (cur.results.length >= settings.rounds) {
      goTo('done');
      const s = summarize(cur.results);
      log('results', { correct: s.correct, rounds: s.rounds, byBounces: s.byBounces.map((g) => `${g.label}: ${g.right}/${g.total}`).join(', ') });
      finish({ result: 'won', stats: { correct: s.correct, rounds: s.rounds, accuracy: s.accuracy, points: s.points, medianRtMs: s.medianRtMs } });
      return;
    }
    const next = makeRound(settings.size, settings.bumpers);
    cur.round = next;
    setRound(next);
    setPreviewLeft(1);
    logRound(next, cur.results.length + 1);
    goTo('preview');
  }, [finish, goTo, log, logRound, settings.bumpers, settings.rounds, settings.size]);

  useEffect(() => {
    if (status !== 'running') return;
    const onKey = (e: KeyboardEvent) => {
      if (e.repeat || e.ctrlKey || e.metaKey || e.altKey) return;
      if ((e.target as HTMLElement | null)?.closest('input, select, textarea')) return;
      if ((e.key === 'Enter' || e.key === ' ') && r.current.phase === 'reveal') {
        e.preventDefault();
        onNext();
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [status, onNext]);

  useEffect(() => {
    const s = summarize(results);
    setStats([
      { key: 'round', label: 'Round', value: `${Math.min(results.length + (phase === 'reveal' || phase === 'done' ? 0 : 1), settings.rounds)}/${settings.rounds}` },
      { key: 'correct', label: 'Right', value: s.correct },
      { key: 'points', label: 'Points', value: s.points },
    ]);
  }, [results, phase, settings.rounds, setStats]);

  const roundNo = results.length + (phase === 'reveal' || phase === 'done' ? 0 : 1);
  return (
    <Board
      round={round}
      phase={phase}
      result={phase === 'reveal' || phase === 'done' ? (results[results.length - 1] ?? null) : null}
      roundNo={roundNo}
      rounds={settings.rounds}
      previewLeft={previewLeft}
      summary={phase === 'done' ? summarize(results) : null}
      onPick={onPick}
      onNext={onNext}
    />
  );
}
