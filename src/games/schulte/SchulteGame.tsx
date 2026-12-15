import { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react';
import type { GameProps } from '../../core/games/types';
import { usePausableClock } from '../../core/session/usePausableClock';
import { mean, round } from '../../core/trials/stats';
import { Board } from './Board';
import { centreCell, createGame, tap, target } from './engine';
import type { SchulteSettings } from './settings';
import './schulte.css';

export function SchulteGame({ settings, status, log, setStats, finish }: GameProps<SchulteSettings>) {
  const [state, setState] = useState(() => createGame(settings));
  const [flash, setFlash] = useState<{ index: number; kind: 'hit' | 'miss'; key: number } | null>(null);
  const stateRef = useRef(state);
  const statusRef = useRef(status);
  statusRef.current = status;
  const now = usePausableClock(status);
  const lastHitAt = useRef<number | null>(null);
  const rts = useRef<number[]>([]);
  const logged = useRef(false);
  const total = state.sequence.length;

  // Keyboard cursor: starts on the centre (the fixation point) and stays put after a pick.
  const [cursor, setCursor] = useState(() => centreCell(settings.size));
  const wrapRef = useRef<HTMLDivElement>(null);
  /** Set by a keyboard pick, so focus comes back if the board was rebuilt (shuffle mode re-keys it on every hit). */
  const refocus = useRef(false);
  const focusCursor = useCallback(() => {
    wrapRef.current?.querySelector<HTMLElement>('.sch-cell[tabindex="0"]')?.focus({ preventScroll: true });
  }, []);

  // On start and resume, put focus on the board so play can begin from the keyboard.
  // (Focus set from code after a mouse click shows no focus ring, so mouse play looks unchanged.)
  useEffect(() => {
    if (status === 'running') focusCursor();
  }, [status, focusCursor]);

  useLayoutEffect(() => {
    if (!refocus.current) return;
    refocus.current = false;
    if (!wrapRef.current?.contains(document.activeElement)) focusCursor();
  }, [state, focusCursor]);

  useEffect(() => {
    if (status === 'running' && !logged.current) {
      logged.current = true;
      lastHitAt.current = now();
      log('board_created', { size: state.size, layout: state.cells });
    }
  }, [status, log, now, state]);

  useEffect(() => {
    setStats([
      { key: 'next', label: 'Find', value: target(state) ?? '✓' },
      { key: 'found', label: 'Found', value: `${state.next}/${total}` },
      { key: 'errors', label: 'Errors', value: state.errors },
    ]);
  }, [state, total, setStats]);

  const onTap = useCallback(
    (index: number) => {
      if (statusRef.current !== 'running') return;
      const prev = stateRef.current;
      const want = target(prev);
      const r = tap(prev, index);
      if (r.outcome === 'ignored') return;
      setCursor(index);
      if (wrapRef.current?.contains(document.activeElement)) refocus.current = true;
      stateRef.current = r.state;
      setState(r.state);
      // After a reshuffle the tapped cell holds a different value, so a hit flash there would
      // light up the wrong item; the reshuffle animation is the feedback instead.
      const reshuffled = r.state.cells !== prev.cells;
      setFlash(reshuffled ? null : { index, kind: r.outcome === 'miss' ? 'miss' : 'hit', key: performance.now() });
      const pos = { row: Math.floor(index / prev.size) + 1, col: (index % prev.size) + 1 };

      if (r.outcome === 'miss') {
        log('miss', { ...pos, tapped: r.value, wanted: want, errors: r.state.errors });
        return;
      }
      const t = now();
      const rt = Math.round(t - (lastHitAt.current ?? t));
      lastHitAt.current = t;
      rts.current.push(rt);
      log('hit', { ...pos, value: r.value, rtMs: rt, found: r.state.next });
      if (r.state.shuffleOnHit && r.outcome === 'hit') log('reshuffle', { layout: r.state.cells });

      if (r.outcome === 'done') {
        const slowest = rts.current.reduce((best, v, i) => (v > rts.current[best] ? i : best), 0);
        finish({
          result: 'won',
          stats: {
            found: r.state.next,
            errors: r.state.errors,
            meanRtMs: Math.round(mean(rts.current)),
            slowestTarget: r.state.sequence[slowest],
            slowestRtMs: rts.current[slowest],
            accuracy: round((r.state.next / (r.state.next + r.state.errors)) * 100),
          },
        });
      }
    },
    [finish, log, now],
  );

  return (
    <div className="sch-wrap" ref={wrapRef}>
      <div className="sch-prompt" aria-live="polite">
        {status === 'finished' ? 'Done!' : <>Find <strong key={state.next}>{target(state)}</strong></>}
      </div>
      <Board state={state} markFound={settings.markFound} flash={flash} onTap={onTap} cursor={cursor} onCursor={setCursor} />
    </div>
  );
}
