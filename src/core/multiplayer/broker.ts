import type { DataConnection, Peer, PeerError } from 'peerjs';
import { BufferedChannel, type Channel } from './channel';
import { DEFAULT_ICE_SERVERS, type RtcOptions } from './webrtc';

/**
 * Short room codes through the free public PeerJS server (0.peerjs.com).
 *
 * The host registers the peer id `braingame-<app>-<code>` there; a guest types the 4-digit code
 * and connects to that id. The server only introduces the peers: once connected, all game
 * traffic goes directly between the browsers over WebRTC, as with the copy-and-paste codes.
 *
 * The server is run by a third party, with no uptime guarantee: when it can't be reached the
 * lobby falls back to the copy-and-paste codes (webrtc.ts). PeerJS is loaded only when a room
 * is hosted or joined.
 */

export const ROOM_CODE_LENGTH = 4;
const MAX_CODE_TRIES = 6;
const CONNECT_TIMEOUT_MS = 15_000;

export class BrokerError extends Error {
  override name = 'BrokerError';
  constructor(
    message: string,
    /** The public server could not be used at all: offer the copy-and-paste codes instead. */
    readonly unreachable = false,
  ) {
    super(message);
  }
}

/** A random 4-digit room code, e.g. "0427". */
export function randomRoomCode(rng: () => number = Math.random): string {
  return String(Math.floor(rng() * 10 ** ROOM_CODE_LENGTH)).padStart(ROOM_CODE_LENGTH, '0');
}

/** Digits only, or null if it isn't a 4-digit code. Spaces and dashes are ignored. */
export function parseRoomCode(input: string): string | null {
  const digits = input.replace(/[\s-]/g, '');
  return new RegExp(`^\\d{${ROOM_CODE_LENGTH}}$`).test(digits) ? digits : null;
}

export function brokerPeerId(app: string, code: string): string {
  return `braingame-${app.replace(/[^a-z0-9]/gi, '')}-${code}`;
}

async function loadPeer(): Promise<typeof Peer> {
  try {
    return (await import('peerjs')).Peer;
  } catch {
    throw new BrokerError('Could not load the online code. Check your connection and try again.', true);
  }
}

function peerOptions(options: RtcOptions) {
  return { config: { iceServers: options.iceServers ?? DEFAULT_ICE_SERVERS }, debug: 0 };
}

/** Wraps a PeerJS data connection (raw strings) as a Channel. */
function toChannel(conn: DataConnection): Channel {
  const channel = new BufferedChannel(
    (text) => void conn.send(text),
    () => conn.close(),
  );
  conn.on('data', (d) => {
    if (typeof d === 'string') channel.emitMessage(d);
  });
  conn.on('close', () => channel.emitClose());
  conn.on('error', () => channel.emitClose());
  return channel;
}

/** Network-level failures mean the server itself is the problem, not the code. */
function isUnreachable(e: PeerError<string>): boolean {
  return ['network', 'server-error', 'socket-error', 'socket-closed', 'ssl-unavailable', 'browser-incompatible'].includes(e.type);
}

export interface HostedCode {
  code: string;
  close(): void;
}

/**
 * Host: registers a free 4-digit code (retrying if one is taken) and hands every guest that
 * connects to it to `onChannel`.
 */
export async function hostWithCode(app: string, onChannel: (channel: Channel) => void, options: RtcOptions = {}): Promise<HostedCode> {
  const PeerClass = await loadPeer();
  for (let attempt = 0; attempt < MAX_CODE_TRIES; attempt++) {
    const code = randomRoomCode();
    const peer = new PeerClass(brokerPeerId(app, code), peerOptions(options));
    const result = await new Promise<'open' | 'taken' | PeerError<string>>((resolve) => {
      peer.once('open', () => resolve('open'));
      peer.once('error', (e) => resolve(e.type === 'unavailable-id' ? 'taken' : e));
    });
    if (result === 'taken') {
      peer.destroy();
      continue;
    }
    if (result !== 'open') {
      peer.destroy();
      throw new BrokerError('The room-code server can’t be reached right now.', isUnreachable(result));
    }
    peer.on('connection', (conn) => {
      conn.once('open', () => onChannel(toChannel(conn)));
    });
    // Guests can only find the room while the host is registered: re-register after a blip.
    peer.on('disconnected', () => {
      if (!peer.destroyed) peer.reconnect();
    });
    peer.on('error', () => {}); // per-connection errors surface as channel closes
    return { code, close: () => peer.destroy() };
  }
  throw new BrokerError('Could not find a free room code. Try again.');
}

export interface JoinedCode {
  channel: Channel;
  close(): void;
}

/** Guest: connects to the host registered under `code`. Resolves once the link is open. */
export async function joinWithCode(app: string, code: string, options: RtcOptions = {}): Promise<JoinedCode> {
  const PeerClass = await loadPeer();
  const peer = new PeerClass(peerOptions(options));
  try {
    const channel = await new Promise<Channel>((resolve, reject) => {
      const timer = setTimeout(
        () => reject(new BrokerError('Could not connect to that room. Check the code, or try the code-free option.')),
        CONNECT_TIMEOUT_MS,
      );
      const fail = (e: BrokerError) => {
        clearTimeout(timer);
        reject(e);
      };
      peer.on('error', (e) => {
        if (e.type === 'peer-unavailable') fail(new BrokerError(`No room with code ${code}. Check the code with the host.`));
        else fail(new BrokerError('The room-code server can’t be reached right now.', isUnreachable(e)));
      });
      peer.once('open', () => {
        const conn = peer.connect(brokerPeerId(app, code), { reliable: true, serialization: 'raw' });
        conn.once('open', () => {
          clearTimeout(timer);
          resolve(toChannel(conn));
        });
      });
    });
    // The server is no longer needed once connected; the link itself stays up.
    peer.disconnect();
    return { channel, close: () => peer.destroy() };
  } catch (e) {
    peer.destroy();
    throw e;
  }
}
