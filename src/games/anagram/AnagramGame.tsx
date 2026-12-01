import { useCallback, useEffect, useRef, useState } from 'react';
import type { GameProps } from '../../core/games/types';
import { usePausableClock } from '../../core/session/usePausableClock';
import { Board, type Action, type Flash } from './Board';
import {
  backspace,
  clearEntry,
  createGame,
  currentLength,
  maxHints,
  placeTile,
  reshuffle,
  skip,
  solvedCount,
  summarize,
  takeHint,
  typeLetter,
  type AnagramState,
  type PlaceResult,
} from './engine';
import type { AnagramSettings } from './settings';
import './anagram.css';

export function AnagramGame({ settings, status, log, setStats, finish }: GameProps<AnagramSettings>) {
  const [state, setState] = useState(() => createGame(settings));
  const [flash, setFlash] = useState<Flash | null>(null);
  const [note, setNote] = useState<string | null>(null);
  const durationMs = settings.durationSec * 1000;
  const [remainingMs, setRemainingMs] = useState(durationMs);
  const stateRef = useRef(state);
  const statusRef = useRef(status);
  statusRef.current = status;
  const now = usePausableClock(status);
  /** Round start and when the current word appeared (pausable clock). */
  const startedAt = useRef<number | null>(null);
  const shownAt = useRef<number | null>(null);
  const over = useRef(false);

  const update = (next: AnagramState) => {
    stateRef.current = next;
    setState(next);
  };

  const logShown = useCallback(
    (s: AnagramState) => log('word_shown', { n: s.results.length + 1, tiles: s.puzzle.tiles.join('') }),
    [log],
  );

  useEffect(() => {
    if (status === 'running' && startedAt.current == null) {
      startedAt.current = now();
      shownAt.current = startedAt.current;
      log('round_started', { durationSec: settings.durationSec, startLength: settings.startLength });
      logShown(stateRef.current);
    }
  }, [status, log, logShown, now, settings]);

  const endRound = useCallback(() => {
    if (over.current) return;
    over.current = true;
    const s = summarize(stateRef.current, settings.durationSec);
    log('time_up', { solved: s.solved, skipped: s.skipped, hints: s.hints, perMinute: s.perMinute, unsolved: stateRef.current.puzzle.word });
    finish({
      result: 'won',
      stats: {
        solved: s.solved,
        skipped: s.skipped,
        hints: s.hints,
        wrongTries: s.wrongTries,
        lengthPoints: s.lengthPoints,
        longest: s.longest,
        meanSolveMs: s.meanSolveMs,
        perMinute: s.perMinute,
      },
    });
  }, [finish, log, settings.durationSec]);

  // Countdown: reads the pausable clock, so pausing freezes the time left.
  useEffect(() => {
    if (status !== 'running') return;
    const tick = () => {
      if (startedAt.current == null) return;
      const left = Math.max(0, durationMs - (now() - startedAt.current));
      setRemainingMs(left);
      if (left <= 0) endRound();
    };
    tick();
    const id = window.setInterval(tick, 100);
    return () => window.clearInterval(id);
  }, [status, now, durationMs, endRound]);

  useEffect(() => {
    const s = summarize(state, settings.durationSec);
    setStats([
      { key: 'solved', label: 'Solved', value: s.solved },
      { key: 'skipped', label: 'Skipped', value: s.skipped },
      { key: 'hints', label: 'Hints', value: s.hints },
      { key: 'length', label: 'Letters', value: currentLength(state) },
    ]);
  }, [state, setStats, settings.durationSec]);

  const playing = () => statusRef.current === 'running' && !over.current;
  const elapsed = useCallback(() => now() - (shownAt.current ?? now()), [now]);

  const handlePlace = useCallback(
    (r: PlaceResult) => {
      if (r.outcome === 'ignored') return;
      const prev = stateRef.current;
      update(r.state);
      const n = prev.results.length + 1;
      if (r.outcome === 'wrong') {
        setFlash({ kind: 'miss', key: performance.now() });
        setNote(null);
        log('wrong', { n, attempt: r.attempt, word: prev.puzzle.word });
      } else if (r.outcome === 'solved' && r.result) {
        shownAt.current = now();
        setFlash({ kind: 'hit', key: performance.now() });
        setNote(null);
        log('solved', { n, word: r.result.word, answer: r.result.answer, timeMs: r.result.timeMs, hints: r.result.hints, wrongTries: r.result.wrongTries });
        if (r.lengthUp) log('length_up', { length: currentLength(r.state) });
        logShown(r.state);
      }
    },
    [log, logShown, now],
  );

  const onTile = useCallback(
    (index: number) => {
      if (playing()) handlePlace(placeTile(stateRef.current, index, elapsed()));
    },
    [handlePlace, elapsed],
  );

  const onLetter = useCallback(
    (letter: string) => {
      if (playing()) handlePlace(typeLetter(stateRef.current, letter, elapsed()));
    },
    [handlePlace, elapsed],
  );

  const onAction = useCallback(
    (action: Action | 'clear') => {
      if (!playing()) return;
      const s = stateRef.current;
      const n = s.results.length + 1;
      switch (action) {
        case 'back':
          return update(backspace(s));
        case 'clear':
          return update(clearEntry(s));
        case 'shuffle':
          return update(reshuffle(s));
        case 'hint': {
          const next = takeHint(s);
          if (!next) return;
          update(next);
          log('hint', { n, hints: next.hints, revealed: next.puzzle.word.slice(0, next.hints) });
          return;
        }
        case 'skip': {
          const r = skip(s, elapsed());
          shownAt.current = now();
          update(r.state);
          setFlash({ kind: 'skip', key: performance.now() });
          setNote(`Skipped: it was ${r.result.word.toUpperCase()}`);
          log('skipped', { n, word: r.result.word, hints: r.result.hints, timeMs: r.result.timeMs });
          logShown(r.state);
          return;
        }
      }
    },
    [log, logShown, now, elapsed],
  );

  // Physical keyboard: letters, Backspace, Escape (clear), Space (shuffle), 1 (hint), 2 (skip).
  useEffect(() => {
    if (status !== 'running') return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.ctrlKey || e.metaKey || e.altKey) return;
      const target = e.target as HTMLElement | null;
      if (target?.closest('input, select, textarea')) return;
      const k = e.key;
      let handled = true;
      if (/^[a-zA-Z]$/.test(k)) {
        if (!e.repeat) onLetter(k);
      } else if (k === 'Backspace' || k === 'Delete') onAction('back');
      else if (k === 'Escape') onAction('clear');
      else if (k === ' ' || k === 'Spacebar') {
        if (!e.repeat) onAction('shuffle');
      } else if (k === '1') {
        if (!e.repeat) onAction('hint');
      } else if (k === '2') {
        if (!e.repeat) onAction('skip');
      } else handled = false;
      // Also keeps Space from clicking a focused control button (e.g. Pause) while you play.
      if (handled) e.preventDefault();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [status, onLetter, onAction]);

  return (
    <Board
      tiles={state.puzzle.tiles}
      entry={state.entry}
      hints={state.hints}
      canHint={state.hints < maxHints(state)}
      timeLeft={remainingMs / durationMs}
      secondsLeft={Math.ceil(remainingMs / 1000)}
      length={currentLength(state)}
      solved={solvedCount(state)}
      started={status !== 'idle'}
      won={status === 'finished'}
      flash={flash}
      note={note}
      puzzleKey={state.seen.length}
      onTile={onTile}
      onAction={onAction}
    />
  );
}
