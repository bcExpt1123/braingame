/**
 * Messages sent between peers. The topology is a star: guests talk only to the host, which
 * keeps the player list and the round, and relays game messages to everyone else.
 */

export interface Player {
  id: string;
  name: string;
  host: boolean;
  ready: boolean;
}

/** A round as sent on the wire. Each peer turns countdownMs into its own local start time. */
export interface WireRound<C> {
  id: number;
  config: C;
  /** Ids of the players taking part (those in the room when the host started it). */
  players: string[];
  countdownMs: number;
}

export type WireMessage<C = unknown> =
  /** guest → host, first message after the link opens */
  | { t: 'hello'; name: string }
  /** host → new guest */
  | { t: 'welcome'; you: string; players: Player[]; busy: boolean }
  /** host → all: the player list changed */
  | { t: 'roster'; players: Player[]; busy: boolean }
  /** guest → host */
  | { t: 'ready'; ready: boolean }
  /** host → round players */
  | { t: 'start'; round: WireRound<C> }
  /** host → all: the round is over, back to the lobby */
  | { t: 'lobby' }
  /** a game message; `from` is set by the host, never trusted from a guest */
  | { t: 'app'; from?: string; type: string; data?: unknown }
  /** leaving on purpose */
  | { t: 'bye' };

export const MAX_NAME_LENGTH = 20;

export function cleanName(name: unknown, fallback = 'Player'): string {
  const s = typeof name === 'string' ? name.replace(/\s+/g, ' ').trim().slice(0, MAX_NAME_LENGTH) : '';
  return s || fallback;
}

/** Parses an incoming message. Anything malformed is dropped (returns null). */
export function parseWire(text: string): WireMessage | null {
  let m: unknown;
  try {
    m = JSON.parse(text);
  } catch {
    return null;
  }
  if (!m || typeof m !== 'object' || typeof (m as { t?: unknown }).t !== 'string') return null;
  const w = m as Record<string, unknown>;
  switch (w.t) {
    case 'hello':
      return { t: 'hello', name: cleanName(w.name) };
    case 'welcome':
      return typeof w.you === 'string' && Array.isArray(w.players)
        ? { t: 'welcome', you: w.you, players: w.players as Player[], busy: !!w.busy }
        : null;
    case 'roster':
      return Array.isArray(w.players) ? { t: 'roster', players: w.players as Player[], busy: !!w.busy } : null;
    case 'ready':
      return { t: 'ready', ready: !!w.ready };
    case 'start': {
      const r = w.round as Partial<WireRound<unknown>> | undefined;
      return r && typeof r.id === 'number' && Array.isArray(r.players) && typeof r.countdownMs === 'number'
        ? { t: 'start', round: r as WireRound<unknown> }
        : null;
    }
    case 'lobby':
      return { t: 'lobby' };
    case 'app':
      return typeof w.type === 'string'
        ? { t: 'app', type: w.type, data: w.data, ...(typeof w.from === 'string' ? { from: w.from } : {}) }
        : null;
    case 'bye':
      return { t: 'bye' };
    default:
      return null;
  }
}
