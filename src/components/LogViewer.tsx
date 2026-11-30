import { useState } from 'react';
import { getGame } from '../core/games/registry';
import { deleteSession } from '../core/logging/logStore';
import { formatEvent } from '../core/logging/formatEvent';
import type { SessionLog } from '../core/logging/types';
import type { ScoreBreakdown } from '../core/scoring/types';
import { formatDateTime, formatDuration } from '../core/utils/format';
import { ScoreCard } from './ScoreCard';

function SessionRow({ session }: { session: SessionLog }) {
  const [open, setOpen] = useState(false);
  const game = getGame(session.gameId);
  const summary = session.summary;
  const breakdown = summary?.scoreBreakdown as ScoreBreakdown | undefined;
  return (
    <li className="session">
      <button className="session-head" onClick={() => setOpen((o) => !o)} aria-expanded={open}>
        <span aria-hidden>{game?.icon ?? '❔'}</span>
        <span className="session-title">
          <strong>{game?.name ?? session.gameId}</strong>
          <span className="muted small">
            {formatDateTime(session.startedAt)}
            {game ? ` · ${game.describeSettings(game.normalizeSettings(session.settings))}` : ''}
          </span>
        </span>
        <span className={`badge status-${session.status}`}>
          {session.status}
          {summary?.result ? ` · ${summary.result}` : ''}
        </span>
        <span className="mono small">{summary ? formatDuration(summary.durationMs) : '—'}</span>
        <span className="mono session-score">{typeof summary?.score === 'number' ? summary.score.toLocaleString() : ''}</span>
      </button>
      {open && (
        <div className="session-body">
          {breakdown && <ScoreCard score={breakdown} compact />}
          {summary && (
            <dl className="summary">
              {Object.entries(summary)
                .filter(([k]) => k !== 'scoreBreakdown')
                .map(([k, v]) => (
                  <div key={k}>
                    <dt>{k}</dt>
                    <dd className="mono">{k === 'durationMs' ? formatDuration(Number(v)) : String(v)}</dd>
                  </div>
                ))}
            </dl>
          )}
          <p className="muted small">
            {session.events.length} events{session.truncated ? ' (older events were trimmed)' : ''}
          </p>
          <ol className="event-list tall">
            {session.events.map((e, i) => (
              <li key={i} className={`event event-${e.type}`}>
                <span className="mono muted">{formatDuration(e.elapsedMs)}</span>
                <span>{formatEvent(game, e)}</span>
                <span className="muted small">{new Date(e.t).toLocaleTimeString()}</span>
              </li>
            ))}
          </ol>
          <button
            className="btn small danger"
            onClick={() => confirm('Delete this session log?') && deleteSession(session.id)}
          >
            Delete session
          </button>
        </div>
      )}
    </li>
  );
}

export function LogViewer({ sessions }: { sessions: SessionLog[] }) {
  if (sessions.length === 0) return <p className="muted empty">No sessions match.</p>;
  return (
    <ul className="session-list">
      {sessions.map((s) => (
        <SessionRow key={s.id} session={s} />
      ))}
    </ul>
  );
}
