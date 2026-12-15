import { useCallback, useEffect, useRef, useState } from 'react';
import type { MultiplayerProps } from '../../core/games/types';
import { RaceClock, TWO_PLAYER_KEYMAPS, useCountdown, usePlayerKeys, type PadAction } from '../../core/multiplayer';
import { formatDuration } from '../../core/utils/format';
import { newSeed } from '../../core/utils/random';
import { Board } from './Board';
import { centreCell, tap, target, type SchulteState } from './engine';
import { createRaceBoard, movePad } from './multiplayer';
import { describeSettings, type SchulteSettings } from './settings';
import './schulte.css';

const COUNTDOWN_MS = 3000;
const NAMES = ['Player 1', 'Player 2'];

interface Run {
  state: SchulteState;
  cursor: number;
  flash: { index: number; kind: 'hit' | 'miss'; key: number } | null;
  finishedMs?: number;
}

interface Race {
  settings: SchulteSettings;
  runs: Run[];
  startAt: number;
  /** Set when someone finishes, or the race is stopped. */
  over: { winner: number | null; at: number } | null;
}

/**
 * Two players on one computer, each on their own copy of the same board. Player 1 uses
 * W A S D + Space, player 2 the arrows + Enter: on two keyboards, or sharing one. Taps work too,
 * for a tablet between two players. First to find every value wins.
 */
export function LocalVersus({ settings, onBusyChange }: MultiplayerProps<SchulteSettings>) {
  const [race, setRace] = useState<Race | null>(null);
  const raceRef = useRef(race);
  raceRef.current = race;
  const [wins, setWins] = useState([0, 0]);
  const countdown = useCountdown(race && !race.over ? race.startAt : null);
  const live = !!race && !race.over && countdown === 0;

  useEffect(() => onBusyChange(!!race && !race.over), [race, onBusyChange]);
  useEffect(() => () => onBusyChange(false), [onBusyChange]);

  const start = () => {
    const seed = newSeed();
    const board = createRaceBoard(settings, seed);
    const run: Run = { state: board, cursor: centreCell(settings.size), flash: null };
    // Moves focus off the Start button, so Space / Enter for picking can't press it again.
    (document.activeElement as HTMLElement | null)?.blur();
    setRace({ settings, runs: [run, { ...run }], startAt: performance.now() + COUNTDOWN_MS, over: null });
  };

  const stop = () => setRace((r) => (r && !r.over ? { ...r, over: { winner: null, at: performance.now() } } : r));

  const pick = useCallback((player: number, index: number) => {
    const r = raceRef.current;
    if (!r || r.over || performance.now() < r.startAt) return;
    const run = r.runs[player];
    const res = tap(run.state, index);
    if (res.outcome === 'ignored') return;
    const t = performance.now();
    const reshuffled = res.state.cells !== run.state.cells;
    const next: Run = {
      state: res.state,
      cursor: index,
      flash: reshuffled ? null : { index, kind: res.outcome === 'miss' ? 'miss' : 'hit', key: t },
      ...(res.outcome === 'done' ? { finishedMs: t - r.startAt } : {}),
    };
    const runs = r.runs.map((x, i) => (i === player ? next : x));
    const over = res.outcome === 'done' ? { winner: player, at: t } : null;
    const updated = { ...r, runs, over };
    raceRef.current = updated;
    setRace(updated);
    if (over) setWins((w) => w.map((n, i) => (i === player ? n + 1 : n)));
  }, []);

  const onKey = useCallback(
    (player: number, action: PadAction) => {
      const r = raceRef.current;
      if (!r) return;
      const run = r.runs[player];
      if (!run) return;
      if (action === 'select') {
        pick(player, run.cursor);
        return;
      }
      if (r.over) return;
      const cursor = movePad(run.cursor, run.state.size, action);
      setRace({ ...r, runs: r.runs.map((x, i) => (i === player ? { ...x, cursor } : x)) });
    },
    [pick],
  );
  usePlayerKeys(TWO_PLAYER_KEYMAPS, !!race && !race.over, onKey);

  const total = race ? race.runs[0].state.sequence.length : settings.size * settings.size;

  return (
    <div className="sch-mp">
      <div className="panel sch-mp-bar">
        {race ? (
          <>
            <RaceClock startAt={race.startAt} stopAt={race.over?.at ?? (live ? null : race.startAt)} />
            <span className="muted small">{describeSettings(race.settings)}</span>
            <span className="small">
              Wins: <strong>{wins[0]}</strong> – <strong>{wins[1]}</strong>
            </span>
            {race.over ? (
              <button className="btn primary" onClick={start}>Rematch</button>
            ) : (
              <button className="btn danger" onClick={stop}>Stop</button>
            )}
          </>
        ) : (
          <>
            <span className="muted small">
              Same board for both players. First to find all {total} wins.
            </span>
            <button className="btn primary" onClick={start}>Start race</button>
          </>
        )}
      </div>

      {race?.over && (
        <div className={`result-banner ${race.over.winner == null ? 'neutral' : 'won'}`}>
          {race.over.winner == null ? (
            'Race stopped.'
          ) : (
            <>
              <strong>{NAMES[race.over.winner]} wins!</strong> in {formatDuration(race.runs[race.over.winner].finishedMs ?? 0)}
            </>
          )}
        </div>
      )}

      <div className="sch-duo">
        {[0, 1].map((p) => {
          const run = race?.runs[p];
          const map = TWO_PLAYER_KEYMAPS[p];
          return (
            <section key={p} className={`sch-side p${p + 1}${race?.over?.winner === p ? ' winner' : ''}`} aria-label={NAMES[p]}>
              <div className="sch-side-head">
                <h3>{NAMES[p]}</h3>
                <div className="sch-keys">
                  {map.hints.map((h) => (
                    <span key={h.action}>
                      {h.keys.map((k) => <kbd key={k}>{k}</kbd>)} {h.action.split(' (')[0]}
                    </span>
                  ))}
                </div>
              </div>
              {run ? (
                <>
                  <div className="sch-prompt" aria-live="polite">
                    {run.finishedMs != null ? 'Done!' : <>Find <strong key={run.state.next}>{target(run.state)}</strong></>}
                  </div>
                  <Board
                    state={run.state}
                    markFound={race.settings.markFound}
                    flash={run.flash}
                    cursor={run.cursor}
                    showCursor={!race.over}
                    onTap={(i) => pick(p, i)}
                  />
                  <div className="sch-side-stats">
                    <span>Found <strong>{run.state.next}/{total}</strong></span>
                    <span>Errors <strong>{run.state.errors}</strong></span>
                  </div>
                  {countdown != null && countdown > 0 && (
                    <div className="mp-countdown" aria-live="assertive">
                      <span key={countdown}>{countdown}</span>
                    </div>
                  )}
                </>
              ) : (
                <p className="muted small">Press <strong>Start race</strong>. A 3-second countdown starts the race.</p>
              )}
            </section>
          );
        })}
      </div>
      <p className="muted small">
        Two keyboards work too: each player just uses their own keys. Taps and clicks also count, for playing on a tablet.
      </p>
    </div>
  );
}
