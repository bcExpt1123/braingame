import { useEffect, useState } from 'react';
import { formatDuration } from '../utils/format';
import { rankRace, type RaceEntry } from './race';
import './multiplayer.css';

interface Props {
  entries: readonly RaceEntry[];
  /** Progress needed to finish, for the progress bars. */
  total: number;
  selfId?: string | null;
}

/** Live standings, and the final ranking once everyone has finished. Any race-style game. */
export function RaceStandings({ entries, total, selfId }: Props) {
  return (
    <ol className="mp-standings" aria-live="polite">
      {rankRace(entries).map((e) => (
        <li key={e.id} className={[e.id === selfId && 'self', e.finishedMs != null && 'done', e.left && 'left'].filter(Boolean).join(' ')}>
          <span className="mp-name-text">
            {e.name}
            {e.id === selfId && <span className="muted small"> (you)</span>}
          </span>
          <span className="small mono">
            {e.left ? 'left' : e.finishedMs != null ? formatDuration(e.finishedMs) : `${e.progress}/${total}`}
            {e.errors > 0 && <span className="muted"> · {e.errors}✗</span>}
          </span>
          <span className="mp-bar" aria-hidden>
            <i style={{ width: `${total ? (e.progress / total) * 100 : 0}%` }} />
          </span>
        </li>
      ))}
    </ol>
  );
}

/**
 * Time since `startAt` (performance.now() time), ticking. Frozen at `stopAt` when given;
 * shows 00:00.0 during the countdown.
 */
export function RaceClock({ startAt, stopAt }: { startAt: number; stopAt?: number | null }) {
  const [now, setNow] = useState(() => performance.now());
  useEffect(() => {
    if (stopAt != null) return;
    let raf = 0;
    const tick = () => {
      setNow(performance.now());
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [stopAt]);
  return <span className="mono">{formatDuration(Math.max(0, (stopAt ?? now) - startAt))}</span>;
}
