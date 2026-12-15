import { useEffect, useState } from 'react';
import type { GameStatus, Stat } from '../core/games/types';
import { formatDuration } from '../core/utils/format';

interface Props {
  status: GameStatus;
  stats: Stat[];
  getElapsed: () => number;
  onStart: () => void;
  onPause: () => void;
  onResume: () => void;
  onStop: () => void;
  /** The shell's keyboard shortcuts are on: show them in tooltips. */
  shortcuts?: boolean;
}

function Clock({ status, getElapsed }: Pick<Props, 'status' | 'getElapsed'>) {
  const [, tick] = useState(0);
  useEffect(() => {
    tick((n) => n + 1);
    if (status !== 'running') return;
    const id = setInterval(() => tick((n) => n + 1), 100);
    return () => clearInterval(id);
  }, [status]);
  const ms = status === 'idle' ? 0 : getElapsed();
  return <span className="stat-value mono">{formatDuration(ms)}</span>;
}

export function ControlBar({ status, stats, getElapsed, onStart, onPause, onResume, onStop, shortcuts }: Props) {
  const active = status === 'running' || status === 'paused';
  /** Tooltip and aria-keyshortcuts for a button, when shortcuts are on. */
  const keyProps = (title: string, key: string) =>
    shortcuts ? { title: `${title} (${key})`, 'aria-keyshortcuts': key } : {};
  return (
    <div className="control-bar">
      <div className="controls">
        <button className="btn primary" onClick={onStart} title={active ? 'Restart with a new board' : 'Start'} {...keyProps(active ? 'Restart with a new board' : 'Start', 'N')}>
          {status === 'idle' ? 'Start' : active ? 'Restart' : 'New game'}
        </button>
        {status === 'paused' ? (
          <button className="btn" onClick={onResume} {...keyProps('Resume', 'P')}>Resume</button>
        ) : (
          <button className="btn" onClick={onPause} disabled={status !== 'running'} {...keyProps('Pause', 'P')}>Pause</button>
        )}
        <button className="btn danger" onClick={onStop} disabled={!active} {...keyProps('Stop', 'X')}>Stop</button>
      </div>
      <div className="stats">
        <div className="stat">
          <span className="stat-label">Time</span>
          <Clock status={status} getElapsed={getElapsed} />
        </div>
        {stats.map((s) => (
          <div className="stat" key={s.key}>
            <span className="stat-label">{s.label}</span>
            <span className="stat-value mono">{s.value}</span>
          </div>
        ))}
      </div>
    </div>
  );
}
