import { useCallback, useEffect, useRef, useState } from 'react';
import type { GameProps } from '../../core/games/types';
import { usePausableClock } from '../../core/session/usePausableClock';
import { shuffle } from '../../core/utils/random';
import { Board } from './Board';
import { applyAffix, checkWord, chooseRoots, summarize, wordPoints, wordsFor, type Check, type RootResult } from './engine';
import type { RootBuilderSettings } from './settings';
import './rootbuilder.css';

/** The words you missed stay up this long before the next root. */
const BETWEEN_MS = 3000;

export function RootBuilderGame({ settings, status, log, setStats, finish }: GameProps<RootBuilderSettings>) {
  const now = usePausableClock(status);
  const [roots] = useState(() => chooseRoots(settings.roots, settings.affixes));
  const [rootIdx, setRootIdx] = useState(0);
  const [found, setFound] = useState<{ word: string; affixes: number }[]>([]);
  const [typed, setTyped] = useState('');
  const [last, setLast] = useState<{ check: Check; key: number } | null>(null);
  const [between, setBetween] = useState(false);
  const [missed, setMissed] = useState<string[]>([]);
  const [results, setResults] = useState<RootResult[]>([]);
  const [done, setDone] = useState(false);
  const perRoot = settings.secondsPerRoot * 1000;
  const [remaining, setRemaining] = useState(perRoot);
  const r = useRef({ idx: 0, started: false, since: 0, phase: 'idle' as 'idle' | 'play' | 'between' | 'done', found: [] as { word: string; affixes: number }[], results: [] as RootResult[] });
  const root = roots[rootIdx];
  const words = useRef(new Map<string, Map<string, string[]>>());
  const wordsOf = useCallback(
    (rt: string) => {
      let m = words.current.get(rt);
      if (!m) words.current.set(rt, (m = wordsFor(rt, settings.affixes)));
      return m;
    },
    [settings.affixes],
  );

  const startRoot = useCallback(
    (idx: number) => {
      const cur = r.current;
      cur.idx = idx;
      cur.found = [];
      cur.phase = 'play';
      cur.since = now();
      setRootIdx(idx);
      setFound([]);
      setTyped('');
      setLast(null);
      setBetween(false);
      setRemaining(perRoot);
      log('root_started', { n: idx + 1, root: roots[idx], possible: wordsOf(roots[idx]).size });
    },
    [now, perRoot, log, roots, wordsOf],
  );

  const endRoot = useCallback(() => {
    const cur = r.current;
    if (cur.phase !== 'play') return;
    const rt = roots[cur.idx];
    const all = wordsOf(rt);
    const points = cur.found.reduce((s, f) => s + wordPoints(f.word, f.affixes), 0);
    const res: RootResult = { root: rt, found: cur.found.map((f) => f.word), points, possible: all.size, mostAffixes: cur.found.reduce((m, f) => Math.max(m, f.affixes), 0) };
    cur.results = [...cur.results, res];
    setResults(cur.results);
    const left = [...all.keys()].filter((w) => !res.found.includes(w));
    setMissed(shuffle(left).slice(0, 8).sort());
    log('root_done', { root: rt, found: res.found.length, possible: res.possible, points });
    if (cur.idx + 1 >= roots.length) {
      cur.phase = 'done';
      const s = summarize(cur.results);
      setDone(true);
      setBetween(true);
      log('game_over', { words: s.words, possible: s.possible, points: s.points });
      finish({ result: 'won', stats: { words: s.words, points: s.points, possible: s.possible, coverage: `${s.coverage}%`, longest: s.longest || '—', mostAffixes: s.mostAffixes } });
      return;
    }
    cur.phase = 'between';
    cur.since = now();
    setBetween(true);
  }, [roots, wordsOf, log, finish, now]);

  useEffect(() => {
    if (status === 'running' && !r.current.started) {
      r.current.started = true;
      startRoot(0);
    }
  }, [status, startRoot]);

  useEffect(() => {
    if (status !== 'running') return;
    const id = window.setInterval(() => {
      const cur = r.current;
      const t = now() - cur.since;
      if (cur.phase === 'play') {
        const left = Math.max(0, perRoot - t);
        setRemaining(left);
        if (left <= 0) endRoot();
      } else if (cur.phase === 'between' && t >= BETWEEN_MS) startRoot(cur.idx + 1);
    }, 100);
    return () => window.clearInterval(id);
  }, [status, now, perRoot, endRoot, startRoot]);

  const onSubmit = useCallback(() => {
    const cur = r.current;
    if (status !== 'running' || cur.phase !== 'play') return;
    const c = checkWord(root, typed, new Set(cur.found.map((f) => f.word)), wordsOf(root));
    if (c.verdict === 'empty') return;
    setTyped('');
    setLast({ check: c, key: performance.now() });
    if (c.verdict === 'ok') {
      cur.found = [...cur.found, { word: c.word, affixes: c.affixes.length }];
      setFound(cur.found);
      log('word', { root, word: c.word, affixes: c.affixes.join(' '), points: wordPoints(c.word, c.affixes.length) });
    } else log('rejected', { root, word: c.word, why: c.verdict });
  }, [status, root, typed, wordsOf, log]);

  const totalPoints = results.reduce((s, x) => s + x.points, 0) + (between ? 0 : found.reduce((s, f) => s + wordPoints(f.word, f.affixes), 0));
  useEffect(() => {
    setStats([
      { key: 'root', label: 'Root', value: `${Math.min(rootIdx + 1, roots.length)} / ${roots.length}` },
      { key: 'words', label: 'Words', value: results.reduce((s, x) => s + x.found.length, 0) + (between ? 0 : found.length) },
      { key: 'points', label: 'Points', value: totalPoints },
    ]);
  }, [rootIdx, roots.length, results, found, between, totalPoints, setStats]);

  return (
    <Board
      root={root}
      rootNo={rootIdx + 1}
      roots={roots.length}
      affixSet={settings.affixes}
      playing={status === 'running' && !between && !done}
      started={status !== 'idle'}
      between={between}
      won={done}
      found={found}
      possible={wordsOf(root).size}
      missed={missed}
      last={last?.check ?? null}
      lastKey={last?.key ?? 0}
      timeLeft={between ? 0 : remaining / perRoot}
      secondsLeft={between ? 0 : Math.ceil(remaining / 1000)}
      summary={done ? summarize(results) : null}
      typed={typed}
      onType={setTyped}
      onAffix={(a) => setTyped((t) => applyAffix(t, root, a))}
      onSubmit={onSubmit}
      onNext={endRoot}
    />
  );
}
