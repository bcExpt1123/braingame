import { formatDuration } from '../utils/format';
import type { AnyGameDefinition } from '../games/types';
import type { LogEvent } from './types';

function compact(value: unknown): string {
  if (value == null) return '';
  if (typeof value !== 'object') return String(value);
  const json = JSON.stringify(value);
  return json.length > 160 ? json.slice(0, 157) + '…' : json;
}

export function defaultFormatEvent(e: LogEvent): string {
  if (!e.data) return e.type;
  const parts = Object.entries(e.data).map(([k, v]) => `${k}=${compact(v)}`);
  return `${e.type} ${parts.join(' ')}`;
}

/** Readable text for the shared lifecycle events every game emits. */
function lifecycleText(game: AnyGameDefinition | undefined, e: LogEvent): string | null {
  const d = e.data ?? {};
  switch (e.type) {
    case 'session_start':
      return `▶ Session started${game ? ` · ${game.describeSettings(game.normalizeSettings(d.settings))}` : ''}`;
    case 'pause':
      return d.auto ? '⏸ Paused (tab hidden)' : '⏸ Paused';
    case 'resume':
      return '▶ Resumed';
    case 'stop':
      return '■ Stopped';
    case 'leave':
      return '↩ Left the game';
    case 'finish':
      return `🏁 Finished${d.result ? `: ${d.result}` : ''} · score ${d.score ?? '—'} · ${formatDuration(Number(d.durationMs ?? 0))}`;
    default:
      return null;
  }
}

export function formatEvent(game: AnyGameDefinition | undefined, e: LogEvent): string {
  return game?.formatEvent?.(e) ?? lifecycleText(game, e) ?? defaultFormatEvent(e);
}
