import { useCallback, useEffect, useRef, useState } from 'react';
import type { GameProps } from '../../core/games/types';
import { usePausableClock } from '../../core/session/usePausableClock';
import { Board } from './Board';
import { describeObj, makeBoard, summarize, twinOf, type BoardResult } from './engine';
import { speedBonus } from './score';
import type { OddFeatureSettings } from './settings';
import './oddfeature.css';

const REVEAL_MS = 1100;

export function OddFeatureGame({ settings, status, log, setStats, finish }: GameProps<OddFeatureSettings>) {
  const now = usePausableClock(status);
  const [board, setBoard] = useState(() => makeBoard(settings));
  const [n, setN] = useState(1);
  const [wrong, setWrong] = useState<{ i: number; twin: number; key: number } | null>(null);
  const [reveal, setReveal] = useState<'found' | 'timeout' | null>(null);
  const [results, setResults] = useState<BoardResult[]>([]);
  const [done, setDone] = useState(false);
  const limit = settings.secondsPerBoard * 1000;
  const [remaining, setRemaining] = useState(limit);
  const r = useRef({ started: false, since: 0, phase: 'idle' as 'idle' | 'search' | 'reveal' | 'done', wrongTaps: 0, bonus: 0, results: [] as BoardResult[], board, n: 1 });

  const begin = useCallback(
    (num: number, b = makeBoard(settings)) => {
      const cur = r.current;
      cur.board = b;
      cur.n = num;
      cur.phase = 'search';
      cur.since = now();
      cur.wrongTaps = 0;
      setBoard(b);
      setN(num);
      setWrong(null);
      setReveal(null);
      setRemaining(limit);
      log('board_shown', { n: num, odd: describeObj(b.objects[b.odd], settings.features), count: b.objects.length });
    },
    [settings, now, limit, log],
  );

  const endBoard = useCallback(
    (found: boolean) => {
      const cur = r.current;
      if (cur.phase !== 'search') return;
      const ms = Math.round(now() - cur.since);
      const res: BoardResult = { n: cur.n, found, wrongTaps: cur.wrongTaps, ms: found ? ms : null };
      if (found) cur.bonus += speedBonus(ms, settings.secondsPerBoard);
      cur.results = [...cur.results, res];
      cur.phase = 'reveal';
      cur.since = now();
      setResults(cur.results);
      setReveal(found ? 'found' : 'timeout');
      log(found ? 'found' : 'time_up', { n: cur.n, ms: found ? ms : undefined, wrongTaps: cur.wrongTaps });
    },
    [now, settings.secondsPerBoard, log],
  );

  useEffect(() => {
    if (status === 'running' && !r.current.started) {
      r.current.started = true;
      begin(1, r.current.board);
    }
  }, [status, begin]);

  useEffect(() => {
    if (status !== 'running') return;
    const id = window.setInterval(() => {
      const cur = r.current;
      const t = now() - cur.since;
      if (cur.phase === 'search') {
        const left = Math.max(0, limit - t);
        setRemaining(left);
        if (left <= 0) endBoard(false);
      } else if (cur.phase === 'reveal' && t >= REVEAL_MS) {
        if (cur.n >= settings.rounds) {
          cur.phase = 'done';
          const s = summarize(cur.results);
          setDone(true);
          log('game_over', { found: s.found, boards: s.boards, wrongTaps: s.wrongTaps });
          finish({ result: 'won', stats: { found: s.found, speedBonus: cur.bonus, wrongTaps: s.wrongTaps, boards: s.boards, medianMs: s.medianMs || '—' } });
        } else begin(cur.n + 1);
      }
    }, 50);
    return () => window.clearInterval(id);
  }, [status, now, limit, endBoard, begin, settings.rounds, log, finish]);

  const onTap = useCallback(
    (i: number) => {
      const cur = r.current;
      if (status !== 'running' || cur.phase !== 'search') return;
      if (i === cur.board.odd) return endBoard(true);
      cur.wrongTaps++;
      setWrong({ i, twin: twinOf(cur.board, i), key: performance.now() });
      log('wrong_tap', { n: cur.n, obj: describeObj(cur.board.objects[i], settings.features) });
    },
    [status, endBoard, log, settings.features],
  );

  useEffect(() => {
    const s = summarize(results);
    setStats([
      { key: 'board', label: 'Board', value: `${Math.min(n, settings.rounds)} / ${settings.rounds}` },
      { key: 'found', label: 'Found', value: s.found },
      { key: 'wrongTaps', label: 'Wrong taps', value: s.wrongTaps + (reveal ? 0 : r.current.wrongTaps) },
    ]);
  }, [results, n, wrong, reveal, setStats, settings.rounds]);

  return (
    <Board
      board={board}
      n={n}
      rounds={settings.rounds}
      features={settings.features}
      playing={status === 'running' && !done}
      started={status !== 'idle'}
      wrong={wrong}
      reveal={done ? 'found' : reveal}
      timeLeft={reveal ? 0 : remaining / limit}
      secondsLeft={reveal ? 0 : Math.ceil(remaining / 1000)}
      results={results}
      summary={done ? summarize(results) : null}
      onTap={onTap}
    />
  );
}
