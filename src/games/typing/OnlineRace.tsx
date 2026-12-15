import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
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
import { SpeedChip, TypingArea } from './Board';
import { clearBuffer, isFinished, rates, typeText, type TypingState } from './engine';
import { createRaceState, describeRace, raceTotalKeys, readProgress, readRaceConfig, type ProgressData, type RaceConfig } from './multiplayer';
import type { TypingSettings } from './settings';
import { loadSpeedUnit, saveSpeedUnit, speed, SPEED_LABEL, type SpeedUnit } from './speed';
import { useTypingInput } from './useTypingInput';
import './typing.css';

/** Progress goes out at most this often while typing (and at once on finishing). */
const SEND_EVERY_MS = 200;

interface Results {
  entries: RaceEntry[];
  total: number;
  selfId: string | null;
}

/**
 * Online typing race over WebRTC: the host deals the same text to everyone from a seed, all start
 * together after a countdown, and each player's progress (in keystrokes) is shown live to the others.
 * First to type every item wins.
 */
export function OnlineRace({ settings, onBusyChange }: MultiplayerProps<TypingSettings>) {
  const mp = useRoom<RaceConfig>('typing');
  const round = mp.state?.status === 'open' ? mp.state.round : null;
  const [last, setLast] = useState<Results | null>(null);

  // Lock the settings panel while a round is on (for the host they become the race's text).
  useEffect(() => onBusyChange(!!round), [round, onBusyChange]);
  useEffect(() => () => onBusyChange(false), [onBusyChange]);
  // Old results don't belong to a new room.
  useEffect(() => setLast(null), [mp.room]);

  if (round) return <RaceView key={round.id} mp={mp} round={round} onResults={setLast} />;

  return (
    <RoomLobby
      mp={mp}
      onStart={() => mp.room?.startRound({ seed: newSeed(), settings })}
      startNote={<>Text for everyone: {describeRace(settings)}. Change it in Settings above. First to type it all wins.</>}
    >
      {last && (
        <div className="ty-last">
          <h3>Last race</h3>
          <RaceStandings entries={last.entries} total={last.total} selfId={last.selfId} />
        </div>
      )}
    </RoomLobby>
  );
}

function RaceView({ mp, round, onResults }: { mp: UseRoom<RaceConfig>; round: Round<RaceConfig>; onResults: (r: Results) => void }) {
  const room = mp.state!;
  const config = useMemo(() => readRaceConfig(round.config), [round.config]);
  const [state, setState] = useState(() => createRaceState(config));
  const stateRef = useRef(state);
  const total = useMemo(() => raceTotalKeys(createRaceState(config)), [config]);
  const [finishedMs, setFinishedMs] = useState<number | null>(null);
  const [others, setOthers] = useState<Record<string, ProgressData>>({});
  const [missKey, setMissKey] = useState(0);
  const [focused, setFocused] = useState(false);
  const [unit, setUnitState] = useState<SpeedUnit>(loadSpeedUnit);
  const setUnit = useCallback((u: SpeedUnit) => {
    setUnitState(u);
    saveSpeedUnit(u);
  }, []);
  const inputRef = useRef<HTMLInputElement>(null);
  const countdown = useCountdown(round.startAt);
  const started = countdown === 0;
  const done = finishedMs != null;
  const active = started && !done;

  // Names are kept from the start, so players who leave still show in the results.
  const names = useRef(new Map<string, string>());
  for (const p of room.players) names.current.set(p.id, p.name);
  const present = new Set(room.players.map((p) => p.id));

  useRoomMessages<unknown>(mp.room, (m) => {
    if (m.type !== 'progress' || !round.players.includes(m.from)) return;
    const d = readProgress(m.data, round.id, total);
    if (d) setOthers((o) => ({ ...o, [m.from]: d }));
  });

  // Progress is sent a few times a second rather than on every key.
  const dirty = useRef(false);
  const send = useCallback(
    (s: TypingState, finished?: number) => {
      dirty.current = false;
      const progress: ProgressData = { round: round.id, keys: s.totals.keys, errors: s.totals.misses };
      if (finished != null) progress.finishedMs = finished;
      mp.room?.send('progress', progress);
    },
    [mp.room, round.id],
  );
  // Also re-renders the speed chip while typing.
  const [, setTick] = useState(0);
  useEffect(() => {
    if (!active) return;
    const id = window.setInterval(() => {
      if (dirty.current) send(stateRef.current);
      setTick((t) => t + 1);
    }, SEND_EVERY_MS);
    return () => window.clearInterval(id);
  }, [active, send]);

  const apply = useCallback(
    (text: string, reset = false) => {
      if (performance.now() < round.startAt || isFinished(stateRef.current) || !text) return;
      const r = typeText(reset ? clearBuffer(stateRef.current) : stateRef.current, text);
      if (r.results.some((x) => x.kind === 'miss')) setMissKey((k) => k + 1);
      stateRef.current = r.state;
      setState(r.state);
      if (isFinished(r.state)) {
        const ms = Math.round(performance.now() - round.startAt);
        setFinishedMs(ms);
        send(r.state, ms);
      } else dirty.current = true;
    },
    [round.startAt, send],
  );

  const handlers = useTypingInput({
    active,
    inputRef,
    getState: () => stateRef.current,
    restore: (snap) => {
      stateRef.current = snap;
      setState(snap);
    },
    apply,
  });

  // The lobby can leave the page scrolled far down (most of all on phones): bring the text and the
  // countdown into view when the race appears, then type the moment the countdown ends.
  // Starting also collapses the settings panel above, so wait two frames for the layout to settle.
  const boardRef = useRef<HTMLDivElement>(null);
  const reveal = useCallback(() => {
    const el = boardRef.current;
    if (!el) return;
    const r = el.getBoundingClientRect();
    const margin = parseFloat(getComputedStyle(el).scrollMarginTop) || 0;
    if (r.top < margin || r.bottom > window.innerHeight) el.scrollIntoView({ block: 'start', behavior: 'smooth' });
  }, []);
  useEffect(() => {
    let raf = requestAnimationFrame(() => (raf = requestAnimationFrame(reveal)));
    return () => cancelAnimationFrame(raf);
  }, [reveal]);
  useEffect(() => {
    if (!started) return;
    inputRef.current?.focus({ preventScroll: true });
    reveal();
  }, [started, reveal]);

  const entries: RaceEntry[] = round.players.map((id) => {
    const self = id === room.selfId;
    const d = self ? { keys: state.totals.keys, errors: state.totals.misses, finishedMs: finishedMs ?? undefined } : others[id];
    return {
      id,
      name: names.current.get(id) ?? '?',
      progress: d?.keys ?? 0,
      errors: d?.errors ?? 0,
      ...(d?.finishedMs != null ? { finishedMs: d.finishedMs } : {}),
      ...(!self && !present.has(id) ? { left: true } : {}),
    };
  });
  const over = raceOver(entries);
  const entriesKey = JSON.stringify(entries);
  useEffect(() => {
    onResults({ entries: JSON.parse(entriesKey) as RaceEntry[], total, selfId: room.selfId });
  }, [entriesKey, total, room.selfId, onResults]);

  const elapsed = done ? finishedMs : started ? performance.now() - round.startAt : 0;
  const mySpeed = speed(state.totals.keys, elapsed, unit);
  const speedShown = unit === 'kps' ? mySpeed.toFixed(1) : String(mySpeed);
  const accuracy = rates(state.totals, elapsed).accuracy;
  const isHost = room.role === 'host';

  return (
    <div className="ty-online">
      <div ref={boardRef} className={`ty-board ty-${config.settings.mode} ty-race${done ? ' is-won' : ''}`}>
        <div className="qm-top">
          <span className="qm-chip ty-mode-chip">{describeRace(config.settings)}</span>
          <SpeedChip speed={speedShown} unit={unit} onUnit={setUnit} />
          <span className="qm-chip">{accuracy}%</span>
        </div>
        <TypingArea
          state={state}
          started
          running={active}
          done={
            done ? (
              <span className="ty-done">
                Done! <small>{speedShown} {SPEED_LABEL[unit]} · {accuracy}% accuracy</small>
              </span>
            ) : null
          }
          missKey={missKey}
          focused={focused}
          inputRef={inputRef}
          handlers={handlers}
          onFocusChange={setFocused}
          placeholder={active ? 'Type here…' : done ? '' : 'Get ready…'}
        />
        {!started && (
          <div className="mp-countdown" aria-live="assertive">
            <span key={countdown}>{countdown}</span>
          </div>
        )}
      </div>
      <aside className="panel ty-standings">
        <div className="ty-mp-bar">
          <RaceClock startAt={round.startAt} stopAt={done ? round.startAt + finishedMs : started ? null : round.startAt} />
          <span className="muted small">{total} keys</span>
        </div>
        <RaceStandings entries={entries} total={total} selfId={room.selfId} />
        {over ? (
          <p className="ty-over">
            <strong>Race over!</strong>
          </p>
        ) : (
          done && <p className="muted small">Waiting for the others…</p>
        )}
        {isHost ? (
          <button className={`btn${over ? ' primary' : ''}`} onClick={() => mp.room?.endRound()}>
            {over ? 'Back to lobby' : 'End race'}
          </button>
        ) : (
          over && <p className="muted small">The host will start the next race.</p>
        )}
        <button className="btn small danger" onClick={mp.leave}>
          {isHost ? 'Close room' : 'Leave'}
        </button>
      </aside>
    </div>
  );
}
