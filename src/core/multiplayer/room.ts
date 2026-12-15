import type { Channel } from './channel';
import { cleanName, parseWire, type Player, type WireMessage, type WireRound } from './protocol';

export type { Player } from './protocol';

export type RoomRole = 'host' | 'guest';

export interface Round<C> {
  id: number;
  config: C;
  /** Ids of the players taking part. */
  players: string[];
  countdownMs: number;
  /** When play starts, on this device's clock (see RoomOptions.now). */
  startAt: number;
}

export interface RoomState<C> {
  role: RoomRole;
  /** This player's id. A guest has none until the host welcomes it. */
  selfId: string | null;
  /** 'connecting': a guest waiting for the host; 'open': in the room; 'closed': left or lost. */
  status: 'connecting' | 'open' | 'closed';
  closedReason?: string;
  players: Player[];
  /** The round this player is in, or null in the lobby. */
  round: Round<C> | null;
  /** A round is running that this player is not part of (joined late). */
  busy: boolean;
}

/** A game message, with the sender's id filled in by the host. */
export interface RoomMessage<T = unknown> {
  from: string;
  type: string;
  data: T;
}

export interface RoomOptions {
  /** The clock used for round start times. Default: performance.now. */
  now?: () => number;
}

export const HOST_ID = 'h';
export const DEFAULT_COUNTDOWN_MS = 3000;

/**
 * A game room: the player list, ready flags, rounds and game messages, for any game.
 * Transport-agnostic: hand it Channels (from WebRTC, or in memory in tests).
 *
 * The host is the authority. Guests send to the host only; the host relays game messages to
 * everyone else, so `send` reaches every other player whichever side calls it.
 */
export class Room<C = unknown> {
  private _state: RoomState<C>;
  private readonly listeners = new Set<(s: RoomState<C>) => void>();
  private readonly handlers = new Set<(m: RoomMessage) => void>();
  /** host: guest id → channel (named players only); guest: HOST_ID → channel. */
  private readonly links = new Map<string, Channel>();
  private nextPeer = 1;
  private nextRound = 1;
  private readonly now: () => number;

  static host<C>(name: string, options?: RoomOptions): Room<C> {
    return new Room<C>('host', cleanName(name, 'Host'), options);
  }

  static guest<C>(name: string, options?: RoomOptions): Room<C> {
    return new Room<C>('guest', cleanName(name), options);
  }

  private constructor(
    role: RoomRole,
    private readonly name: string,
    options: RoomOptions = {},
  ) {
    this.now = options.now ?? (() => performance.now());
    this._state =
      role === 'host'
        ? { role, selfId: HOST_ID, status: 'open', players: [{ id: HOST_ID, name, host: true, ready: true }], round: null, busy: false }
        : { role, selfId: null, status: 'connecting', players: [], round: null, busy: false };
  }

  get state(): RoomState<C> {
    return this._state;
  }

  get isHost(): boolean {
    return this._state.role === 'host';
  }

  /** Calls `listener` on every state change. Returns an unsubscribe function. */
  subscribe = (listener: (s: RoomState<C>) => void): (() => void) => {
    this.listeners.add(listener);
    return () => this.listeners.delete(listener);
  };

  /** Calls `handler` for every game message from another player. Returns an unsubscribe function. */
  onMessage<T = unknown>(handler: (m: RoomMessage<T>) => void): () => void {
    const h = handler as (m: RoomMessage) => void;
    this.handlers.add(h);
    return () => this.handlers.delete(h);
  }

  /** Sends a game message to every other player in the room. */
  send(type: string, data?: unknown): void {
    if (this._state.status !== 'open') return;
    if (this.isHost) this.broadcast({ t: 'app', from: HOST_ID, type, data });
    else this.links.get(HOST_ID)?.send(JSON.stringify({ t: 'app', type, data } satisfies WireMessage));
  }

  /** Marks this player ready or not. The host is always ready. */
  setReady(ready: boolean): void {
    if (this.isHost || this._state.status !== 'open') return;
    this.links.get(HOST_ID)?.send(JSON.stringify({ t: 'ready', ready } satisfies WireMessage));
    this.update({ players: this._state.players.map((p) => (p.id === this._state.selfId ? { ...p, ready } : p)) });
  }

  // ---------- host ----------

  /** Host: adds a guest whose link just opened. It joins the player list once it says hello. */
  addPeer(channel: Channel): void {
    this.requireHost('addPeer');
    if (this._state.status === 'closed') {
      channel.close();
      return;
    }
    const id = `p${this.nextPeer++}`;
    let named = false;
    channel.listen({
      message: (text) => {
        const msg = parseWire(text);
        if (!msg) return;
        if (!named) {
          if (msg.t !== 'hello') return;
          named = true;
          this.links.set(id, channel);
          this.update({ players: [...this._state.players, { id, name: msg.name, host: false, ready: false }] });
          channel.send(JSON.stringify({ t: 'welcome', you: id, players: this._state.players, busy: !!this._state.round } satisfies WireMessage));
          this.broadcastRoster(id);
          return;
        }
        this.hostReceive(id, msg);
      },
      close: () => this.dropPeer(id),
    });
  }

  /** Host: starts a round for everyone now in the room, after a countdown. */
  startRound(config: C, countdownMs = DEFAULT_COUNTDOWN_MS): Round<C> {
    this.requireHost('startRound');
    const wire: WireRound<C> = { id: this.nextRound++, config, players: this._state.players.map((p) => p.id), countdownMs };
    const round: Round<C> = { ...wire, startAt: this.now() + countdownMs };
    this.update({ round });
    this.broadcast({ t: 'start', round: wire });
    this.broadcastRoster();
    return round;
  }

  /** Host: ends the round and takes everyone back to the lobby. Ready flags reset. */
  endRound(): void {
    this.requireHost('endRound');
    if (!this._state.round) return;
    this.update({ round: null, players: this._state.players.map((p) => ({ ...p, ready: p.host })) });
    this.broadcast({ t: 'lobby' });
    this.broadcastRoster();
  }

  // ---------- guest ----------

  /** Guest: attaches the link to the host and introduces this player. */
  attachHost(channel: Channel): void {
    if (this.isHost) throw new Error('attachHost is for guests');
    if (this._state.status === 'closed') {
      channel.close();
      return;
    }
    this.links.set(HOST_ID, channel);
    channel.listen({
      message: (text) => {
        const msg = parseWire(text);
        if (msg) this.guestReceive(msg as WireMessage<C>);
      },
      close: () => this.closeWith('The connection to the host was lost.'),
    });
    channel.send(JSON.stringify({ t: 'hello', name: this.name } satisfies WireMessage));
  }

  /** Guest: the link to the host could not be made. */
  fail(reason: string): void {
    this.closeWith(reason);
  }

  // ---------- both ----------

  /** Leaves the room. For the host this closes it for everyone. */
  leave(): void {
    if (this._state.status === 'closed') return;
    const bye = JSON.stringify({ t: 'bye' } satisfies WireMessage);
    for (const ch of this.links.values()) {
      ch.send(bye);
      ch.close();
    }
    this.links.clear();
    this.update({ status: 'closed', closedReason: 'You left the room.' });
  }

  // ---------- internals ----------

  private hostReceive(id: string, msg: WireMessage): void {
    switch (msg.t) {
      case 'ready':
        this.update({ players: this._state.players.map((p) => (p.id === id ? { ...p, ready: msg.ready } : p)) });
        this.broadcastRoster();
        break;
      case 'app': {
        const out: WireMessage = { t: 'app', from: id, type: msg.type, data: msg.data };
        this.broadcast(out, id);
        this.emit({ from: id, type: msg.type, data: msg.data });
        break;
      }
      case 'bye':
        this.dropPeer(id);
        break;
      default:
        break; // guests may not send host messages
    }
  }

  private guestReceive(msg: WireMessage<C>): void {
    switch (msg.t) {
      case 'welcome':
        this.update({ selfId: msg.you, status: 'open', players: msg.players, busy: msg.busy });
        break;
      case 'roster':
        this.update({ players: msg.players, busy: msg.busy && !this._state.round });
        break;
      case 'start':
        if (this._state.selfId && msg.round.players.includes(this._state.selfId)) {
          this.update({ round: { ...msg.round, startAt: this.now() + msg.round.countdownMs }, busy: false });
        } else {
          this.update({ busy: true });
        }
        break;
      case 'lobby':
        this.update({ round: null, busy: false });
        break;
      case 'app':
        if (msg.from) this.emit({ from: msg.from, type: msg.type, data: msg.data });
        break;
      case 'bye':
        this.closeWith('The host closed the room.');
        break;
      default:
        break;
    }
  }

  private dropPeer(id: string): void {
    const ch = this.links.get(id);
    if (!ch) return;
    this.links.delete(id);
    ch.close();
    if (this._state.status === 'closed') return;
    this.update({ players: this._state.players.filter((p) => p.id !== id) });
    this.broadcastRoster();
  }

  private closeWith(reason: string): void {
    if (this._state.status === 'closed') return;
    for (const ch of this.links.values()) ch.close();
    this.links.clear();
    this.update({ status: 'closed', closedReason: reason });
  }

  private broadcastRoster(except?: string): void {
    this.broadcast({ t: 'roster', players: this._state.players, busy: !!this._state.round }, except);
  }

  private broadcast(msg: WireMessage<C>, except?: string): void {
    const text = JSON.stringify(msg);
    for (const [id, ch] of this.links) if (id !== except) ch.send(text);
  }

  private emit(m: RoomMessage): void {
    for (const h of this.handlers) h(m);
  }

  private update(patch: Partial<RoomState<C>>): void {
    this._state = { ...this._state, ...patch };
    for (const l of this.listeners) l(this._state);
  }

  private requireHost(what: string): void {
    if (!this.isHost) throw new Error(`${what} is for the host`);
  }
}
