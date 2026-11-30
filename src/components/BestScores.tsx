import type { AnyGameDefinition } from '../core/games/types';
import { bestScores } from '../core/scoring/bestScores';
import { useSessions } from '../core/logging/useSessions';
import { formatDuration } from '../core/utils/format';

export function BestScores({ game, highlightId, limit = 5 }: { game: AnyGameDefinition; highlightId?: string | null; limit?: number }) {
  const sessions = useSessions();
  const best = bestScores(sessions, game.id, limit);
  return (
    <section className="panel">
      <div className="panel-head">
        <h2>Best scores</h2>
      </div>
      {best.length === 0 ? (
        <p className="muted small">No finished games yet.</p>
      ) : (
        <ol className="best-list">
          {best.map(({ session, score }, i) => (
            <li key={session.id} className={session.id === highlightId ? 'highlight' : undefined}>
              <span className="rank">{i + 1}</span>
              <strong className="mono">{score.toLocaleString()}</strong>
              <span className="muted small">
                {game.describeSettings(game.normalizeSettings(session.settings))} · {formatDuration(session.summary?.durationMs ?? 0)}
                {session.summary?.result === 'lost' ? ' · lost' : ''}
              </span>
            </li>
          ))}
        </ol>
      )}
    </section>
  );
}
