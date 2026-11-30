import { useSearchParams } from 'react-router-dom';
import { LogViewer } from '../components/LogViewer';
import { GAMES } from '../core/games/registry';
import { clearSessions, MAX_SESSIONS } from '../core/logging/logStore';
import type { SessionStatus } from '../core/logging/types';
import { useSessions } from '../core/logging/useSessions';

const STATUSES: SessionStatus[] = ['finished', 'stopped', 'abandoned', 'running'];

export function LogsPage() {
  const sessions = useSessions();
  const [params, setParams] = useSearchParams();
  const gameId = params.get('game') ?? '';
  const status = params.get('status') ?? '';
  const sort = params.get('sort') ?? 'newest';

  const set = (k: string, v: string) => {
    const p = new URLSearchParams(params);
    if (v) p.set(k, v);
    else p.delete(k);
    setParams(p, { replace: true });
  };

  let list = sessions.filter((s) => (!gameId || s.gameId === gameId) && (!status || s.status === status));
  list = sort === 'score'
    ? [...list].sort((a, b) => Number(b.summary?.score ?? -1) - Number(a.summary?.score ?? -1))
    : [...list].reverse();

  const exportJson = () => {
    const blob = new Blob([JSON.stringify(list, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `braingame-logs-${new Date().toISOString().slice(0, 19).replace(/:/g, '-')}.json`;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="logs-page">
      <h1>Session logs</h1>
      <p className="muted small">
        Saved only in this browser (localStorage). The last {MAX_SESSIONS} sessions are kept.
      </p>
      <div className="toolbar">
        <select value={gameId} onChange={(e) => set('game', e.target.value)} aria-label="Game">
          <option value="">All games</option>
          {GAMES.map((g) => (
            <option key={g.id} value={g.id}>{g.name}</option>
          ))}
        </select>
        <select value={status} onChange={(e) => set('status', e.target.value)} aria-label="Status">
          <option value="">Any status</option>
          {STATUSES.map((s) => (
            <option key={s} value={s}>{s}</option>
          ))}
        </select>
        <select value={sort} onChange={(e) => set('sort', e.target.value === 'newest' ? '' : e.target.value)} aria-label="Sort">
          <option value="newest">Newest first</option>
          <option value="score">Highest score</option>
        </select>
        <span className="spacer" />
        <button className="btn small" onClick={exportJson} disabled={list.length === 0}>Export JSON</button>
        <button
          className="btn small danger"
          disabled={list.length === 0}
          onClick={() => {
            const what = gameId ? `all ${GAMES.find((g) => g.id === gameId)?.name} logs` : 'ALL logs';
            if (confirm(`Delete ${what}? This cannot be undone.`)) clearSessions(gameId || undefined);
          }}
        >
          Clear
        </button>
      </div>
      <p className="muted small">{list.length} sessions</p>
      <LogViewer sessions={list} />
    </div>
  );
}
