import { useCallback, useEffect, useRef, useState } from 'react';
import type { GameProps } from '../../core/games/types';
import { usePausableClock } from '../../core/session/usePausableClock';
import { Board } from './Board';
import { checkWord, choosePrefix, suggestions, summarize, wordCount, wordPoints, type Check } from './engine';
import { effectiveMin, type WordStartsSettings } from './settings';
import './wordstarts.css';

export function WordStartsGame({ settings, status, log, setStats, finish }: GameProps<WordStartsSettings>) {
  const now = usePausableClock(status);
  const [prefix] = useState(() => choosePrefix(settings));
  const [found, setFound] = useState<string[]>([]);
  const [typed, setTyped] = useState('');
  const [last, setLast] = useState<{ check: Check; key: number } | null>(null);
  const durationMs = settings.durationSec * 1000;
  const [remaining, setRemaining] = useState(durationMs);
  const [missed, setMissed] = useState<string[]>([]);
  const r = useRef({ startedAt: null as number | null, over: false, found: [] as string[], repeats: 0, rejected: 0 });

  useEffect(() => {
    if (status === 'running' && r.current.startedAt == null) {
      r.current.startedAt = now();
      log('round_started', { prefix, durationSec: settings.durationSec, minLength: effectiveMin(settings), available: wordCount(prefix, settings) });
    }
  }, [status, now, log, prefix, settings]);

  const end = useCallback(() => {
    const cur = r.current;
    if (cur.over) return;
    cur.over = true;
    setRemaining(0);
    const s = summarize(cur.found, cur.repeats, cur.rejected);
    const set = new Set(cur.found);
    setMissed(suggestions(prefix, set, settings));
    log('time_up', { words: s.words, points: s.points, longest: s.longest });
    finish({ result: 'won', stats: { words: s.words, points: s.points, longest: s.longest || '—', meanLength: s.meanLength, repeats: s.repeats, rejected: s.rejected } });
  }, [finish, log, prefix, settings]);

  useEffect(() => {
    if (status !== 'running') return;
    const id = window.setInterval(() => {
      const cur = r.current;
      if (cur.over || cur.startedAt == null) return;
      const left = Math.max(0, durationMs - (now() - cur.startedAt));
      setRemaining(left);
      if (left <= 0) end();
    }, 100);
    return () => window.clearInterval(id);
  }, [status, now, durationMs, end]);

  const onSubmit = useCallback(() => {
    const cur = r.current;
    if (status !== 'running' || cur.over) return;
    const c = checkWord(prefix, typed, new Set(cur.found), settings);
    if (c.verdict === 'empty') return;
    setTyped('');
    setLast({ check: c, key: performance.now() });
    if (c.verdict === 'ok') {
      cur.found = [...cur.found, c.word];
      setFound(cur.found);
      log('word', { word: c.word, points: wordPoints(c.word) });
    } else {
      if (c.verdict === 'repeat') cur.repeats++;
      else cur.rejected++;
      log('rejected', { word: c.word, why: c.verdict });
    }
  }, [status, prefix, typed, settings, log]);

  useEffect(() => {
    setStats([
      { key: 'words', label: 'Words', value: found.length },
      { key: 'points', label: 'Points', value: found.reduce((s, w) => s + wordPoints(w), 0) },
      { key: 'left', label: 'Left', value: `${Math.ceil(remaining / 1000)} s` },
    ]);
  }, [found, remaining, setStats]);

  const won = status === 'finished';
  return (
    <Board
      prefix={prefix}
      playing={status === 'running' && !r.current.over}
      started={status !== 'idle'}
      won={won}
      found={found}
      last={last?.check ?? null}
      lastKey={last?.key ?? 0}
      minLength={effectiveMin(settings)}
      timeLeft={remaining / durationMs}
      secondsLeft={Math.ceil(remaining / 1000)}
      summary={won ? summarize(found, r.current.repeats, r.current.rejected) : null}
      missed={missed}
      available={wordCount(prefix, settings)}
      typed={typed}
      onType={setTyped}
      onSubmit={onSubmit}
    />
  );
}
