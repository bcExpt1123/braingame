import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import type { MultiplayerProps } from '../../core/games/types';
import {
  RaceClock,
  raceOver,
  RaceStandings,
  RoomLobby,
  useCountdown,
  useRoom,
  useRoomMessages,
  type RaceEntry,
  type Round,
  type UseRoom,
} from '../../core/multiplayer';
import { newSeed } from '../../core/utils/random';
import { Board } from './Board';
import { centreCell, tap, target } from './engine';
import { createRaceBoard, readProgress, readRaceConfig, type ProgressData, type RaceConfig } from './multiplayer';
import { describeSettings, type SchulteSettings } from './settings';
import './schulte.css';

interface Results {
  entries: RaceEntry[];
  total: number;
  selfId: string | null;
}

/**
 * Online race over WebRTC: the host deals one seeded board to everyone, all start together
 * after a countdown, and each player's progress is shown live to the others.
 */
export function OnlineRace({ settings, onBusyChange }: MultiplayerProps<SchulteSettings>) {
  const mp = useRoom<RaceConfig>('schulte');
  const round = mp.state?.status === 'open' ? mp.state.round : null;
  const [last, setLast] = useState<Results | null>(null);

  // Lock the settings panel while a round is on (for the host they become the round's board).
  useEffect(() => onBusyChange(!!round), [round, onBusyChange]);
  useEffect(() => () => onBusyChange(false), [onBusyChange]);
  // Old results don't belong to a new room.
  useEffect(() => setLast(null), [mp.room]);

  if (round) return <RoundView key={round.id} mp={mp} round={round} onResults={setLast} />;

  return (
    <RoomLobby
      mp={mp}
      onStart={() => mp.room?.startRound({ seed: newSeed(), settings })}
      startNote={<>Board for everyone: {describeSettings(settings)}. Change it in Settings above.</>}
    >
      {last && (
        <div className="sch-last">
          <h3>Last round</h3>
          <RaceStandings entries={last.entries} total={last.total} selfId={last.selfId} />
        </div>
      )}
    </RoomLobby>
  );
}

function RoundView({ mp, round, onResults }: { mp: UseRoom<RaceConfig>; round: Round<RaceConfig>; onResults: (r: Results) => void }) {
  const state = mp.state!;
  const config = useMemo(() => readRaceConfig(round.config), [round.config]);
  const [game, setGame] = useState(() => createRaceBoard(config.settings, config.seed));
  const gameRef = useRef(game);
  const [cursor, setCursor] = useState(() => centreCell(config.settings.size));
  const [flash, setFlash] = useState<{ index: number; kind: 'hit' | 'miss'; key: number } | null>(null);
  const [mine, setMine] = useState<{ finishedMs?: number }>({});
  const [others, setOthers] = useState<Record<string, ProgressData>>({});
  const total = game.sequence.length;
  const countdown = useCountdown(round.startAt);
  const started = countdown === 0;

  // Names are kept from the start, so players who leave still show in the results.
  const names = useRef(new Map<string, string>());
  for (const p of state.players) names.current.set(p.id, p.name);
  const present = new Set(state.players.map((p) => p.id));

  useRoomMessages<unknown>(mp.room, (m) => {
    if (m.type !== 'progress' || !round.players.includes(m.from)) return;
    const d = readProgress(m.data, round.id, total);
    if (d) setOthers((o) => ({ ...o, [m.from]: d }));
  });

  const entries: RaceEntry[] = round.players.map((id) => {
    const self = id === state.selfId;
    const d = self ? { found: game.next, errors: game.errors, finishedMs: mine.finishedMs } : others[id];
    return {
      id,
      name: names.current.get(id) ?? '?',
      progress: d?.found ?? 0,
      errors: d?.errors ?? 0,
      ...(d?.finishedMs != null ? { finishedMs: d.finishedMs } : {}),
      ...(!self && !present.has(id) ? { left: true } : {}),
    };
  });
  const over = raceOver(entries);
  const entriesKey = JSON.stringify(entries);
  useEffect(() => {
    onResults({ entries: JSON.parse(entriesKey) as RaceEntry[], total, selfId: state.selfId });
  }, [entriesKey, total, state.selfId, onResults]);

  // Focus the board when the race starts, so arrow keys + Enter work right away (as in solo).
  const wrapRef = useRef<HTMLDivElement>(null);
  const refocus = useRef(false);
  const focusCursor = useCallback(() => {
    wrapRef.current?.querySelector<HTMLElement>('.sch-cell[tabindex="0"]')?.focus({ preventScroll: true });
  }, []);
  useEffect(() => {
    if (started) focusCursor();
  }, [started, focusCursor]);
  useLayoutEffect(() => {
    if (!refocus.current) return;
    refocus.current = false;
    if (!wrapRef.current?.contains(document.activeElement)) focusCursor();
  }, [game, focusCursor]);

  const onTap = (index: number) => {
    if (performance.now() < round.startAt || mine.finishedMs != null) return;
    const prev = gameRef.current;
    const r = tap(prev, index);
    if (r.outcome === 'ignored') return;
    gameRef.current = r.state;
    setGame(r.state);
    setCursor(index);
    if (wrapRef.current?.contains(document.activeElement)) refocus.current = true;
    const reshuffled = r.state.cells !== prev.cells;
    setFlash(reshuffled ? null : { index, kind: r.outcome === 'miss' ? 'miss' : 'hit', key: performance.now() });
    const progress: ProgressData = { round: round.id, found: r.state.next, errors: r.state.errors };
    if (r.outcome === 'done') {
      progress.finishedMs = Math.round(performance.now() - round.startAt);
      setMine({ finishedMs: progress.finishedMs });
    }
    mp.room?.send('progress', progress);
  };

  const isHost = state.role === 'host';
  const done = mine.finishedMs != null;

  return (
    <div className="sch-online">
      <div className="sch-online-board" ref={wrapRef}>
        <div className="sch-prompt" aria-live="polite">
          {done ? 'Done!' : <>Find <strong key={game.next}>{target(game)}</strong></>}
        </div>
        <Board state={game} markFound={config.settings.markFound} flash={flash} cursor={cursor} onCursor={setCursor} onTap={onTap} />
        {!started && (
          <div className="mp-countdown" aria-live="assertive">
            <span key={countdown}>{countdown}</span>
          </div>
        )}
      </div>
      <aside className="panel sch-standings">
        <div className="sch-mp-bar">
          <RaceClock startAt={round.startAt} stopAt={done ? round.startAt + mine.finishedMs! : started ? null : round.startAt} />
          <span className="muted small">{describeSettings(config.settings)}</span>
        </div>
        <RaceStandings entries={entries} total={total} selfId={state.selfId} />
        {over ? <p className="sch-over"><strong>Round over!</strong></p> : done && <p className="muted small">Waiting for the others…</p>}
        {isHost ? (
          <button className={`btn${over ? ' primary' : ''}`} onClick={() => mp.room?.endRound()}>
            {over ? 'Back to lobby' : 'End round'}
          </button>
        ) : (
          over && <p className="muted small">The host will start the next round.</p>
        )}
        <button className="btn small danger" onClick={mp.leave}>{isHost ? 'Close room' : 'Leave'}</button>
      </aside>
    </div>
  );
}
