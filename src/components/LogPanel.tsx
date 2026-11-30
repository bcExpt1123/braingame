import { useEffect, useRef } from 'react';
import { Link } from 'react-router-dom';
import type { AnyGameDefinition } from '../core/games/types';
import { formatEvent } from '../core/logging/formatEvent';
import { useSession } from '../core/logging/useSessions';
import { formatDuration } from '../core/utils/format';

export function LogPanel({ game, sessionId }: { game: AnyGameDefinition; sessionId: string | null }) {
  const session = useSession(sessionId);
  const listRef = useRef<HTMLOListElement>(null);
  const count = session?.events.length ?? 0;

  useEffect(() => {
    const el = listRef.current;
    if (el) el.scrollTop = el.scrollHeight;
  }, [count]);

  return (
    <aside className="panel log-panel">
      <div className="panel-head">
        <h2>Session log</h2>
        <Link to={`/logs?game=${game.id}`} className="link">All logs →</Link>
      </div>
      {!session ? (
        <p className="muted">Press Start to begin a session. Every action is logged here and saved in this browser.</p>
      ) : (
        <>
          <p className="muted small">
            {count} events · <span className={`badge status-${session.status}`}>{session.status}</span>
          </p>
          <ol className="event-list" ref={listRef}>
            {session.events.map((e, i) => (
              <li key={i} className={`event event-${e.type}`}>
                <span className="mono muted">{formatDuration(e.elapsedMs)}</span>
                <span>{formatEvent(game, e)}</span>
              </li>
            ))}
          </ol>
        </>
      )}
    </aside>
  );
}
