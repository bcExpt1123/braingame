import { BufferedChannel, type Channel } from './channel';
import { decodeSignal, encodeSignal, SignalError } from './signal';

/**
 * WebRTC transport with copy-and-paste signalling (see signal.ts).
 *
 * Each code carries a complete description: ICE candidates are gathered before the code is
 * made ("non-trickle"), so one code each way is enough. Only public STUN servers are used, so
 * a few strict networks (some corporate or mobile NATs) cannot connect; a TURN server could be
 * added through `iceServers`.
 */

export interface RtcOptions {
  iceServers?: RTCIceServer[];
  /** How long to wait for ICE candidates before making the code anyway. */
  gatherTimeoutMs?: number;
}

export const DEFAULT_ICE_SERVERS: RTCIceServer[] = [
  { urls: ['stun:stun.l.google.com:19302', 'stun:stun1.l.google.com:19302'] },
  { urls: 'stun:stun.cloudflare.com:3478' },
];

export function isWebRtcSupported(): boolean {
  return typeof RTCPeerConnection === 'function';
}

function newConnection(options: RtcOptions): RTCPeerConnection {
  return new RTCPeerConnection({ iceServers: options.iceServers ?? DEFAULT_ICE_SERVERS });
}

function gatherIce(pc: RTCPeerConnection, timeoutMs: number): Promise<void> {
  if (pc.iceGatheringState === 'complete') return Promise.resolve();
  return new Promise((resolve) => {
    const done = () => {
      clearTimeout(timer);
      pc.removeEventListener('icegatheringstatechange', onChange);
      resolve();
    };
    const onChange = () => {
      if (pc.iceGatheringState === 'complete') done();
    };
    const timer = setTimeout(done, timeoutMs);
    pc.addEventListener('icegatheringstatechange', onChange);
  });
}

/** Resolves with a Channel once the data channel opens; rejects if the connection fails first. */
function openChannel(pc: RTCPeerConnection, dc: RTCDataChannel): Promise<Channel> {
  return new Promise((resolve, reject) => {
    const channel = new BufferedChannel(
      (text) => dc.send(text),
      () => {
        dc.close();
        pc.close();
      },
    );
    let opened = false;
    dc.onmessage = (e) => {
      if (typeof e.data === 'string') channel.emitMessage(e.data);
    };
    dc.onopen = () => {
      opened = true;
      resolve(channel);
    };
    const lost = () => {
      if (opened) channel.emitClose();
      else reject(new Error('Could not connect. Both players may need to try a different network.'));
      pc.close();
    };
    dc.onclose = lost;
    pc.addEventListener('connectionstatechange', () => {
      if (pc.connectionState === 'failed' || pc.connectionState === 'closed') lost();
    });
  });
}

export interface Invite {
  id: string;
  /** The code to send to the guest. */
  code: string;
  /** 'waiting' for the guest's reply; 'connecting' once the reply was pasted. */
  status: 'waiting' | 'connecting';
}

/**
 * The host's side: makes invite codes and accepts reply codes. Each invite is a separate peer
 * connection, so the host can invite several guests at once. When a guest's link opens it is
 * handed to `onChannel` and the invite disappears from the list.
 */
export class HostInvites {
  private readonly pending = new Map<string, { pc: RTCPeerConnection; invite: Invite }>();
  private readonly listeners = new Set<() => void>();
  private counter = 0;
  private closed = false;
  /** Rebuilt only on change, so it can be a useSyncExternalStore snapshot. */
  private snapshot: Invite[] = [];

  constructor(
    private readonly app: string,
    private readonly onChannel: (channel: Channel) => void,
    private readonly options: RtcOptions = {},
  ) {}

  get list(): Invite[] {
    return this.snapshot;
  }

  subscribe = (listener: () => void): (() => void) => {
    this.listeners.add(listener);
    return () => this.listeners.delete(listener);
  };

  async create(): Promise<Invite> {
    if (this.closed) throw new Error('The room is closed.');
    const id = `${Date.now().toString(36)}${(this.counter++).toString(36)}`;
    const pc = newConnection(this.options);
    const dc = pc.createDataChannel('room', { ordered: true });
    openChannel(pc, dc).then(
      (channel) => {
        this.remove(id, false);
        if (this.closed) channel.close();
        else this.onChannel(channel);
      },
      () => this.remove(id, true),
    );
    await pc.setLocalDescription(await pc.createOffer());
    await gatherIce(pc, this.options.gatherTimeoutMs ?? 4000);
    const sdp = pc.localDescription?.sdp;
    if (!sdp) throw new Error('Could not create an invite.');
    const invite: Invite = { id, code: await encodeSignal({ kind: 'offer', app: this.app, invite: id, sdp }), status: 'waiting' };
    if (this.closed) {
      pc.close();
      throw new Error('The room is closed.');
    }
    this.pending.set(id, { pc, invite });
    this.changed();
    return invite;
  }

  /** Accepts a guest's reply code. The reply names its invite, so any open invite can be answered. */
  async accept(replyCode: string): Promise<void> {
    const reply = await decodeSignal(replyCode);
    if (reply.kind !== 'answer') throw new SignalError('That is an invite code. Paste the reply code the other player sent back.');
    if (reply.app !== this.app) throw new SignalError('That code is for a different game.');
    const entry = this.pending.get(reply.invite);
    if (!entry) throw new SignalError('That reply is for an invite that is no longer open. Make a new invite.');
    if (entry.invite.status !== 'waiting') throw new SignalError('That reply was already used.');
    await entry.pc.setRemoteDescription({ type: 'answer', sdp: reply.sdp });
    entry.invite = { ...entry.invite, status: 'connecting' };
    this.changed();
  }

  cancel(id: string): void {
    this.remove(id, true);
  }

  closeAll(): void {
    this.closed = true;
    for (const id of [...this.pending.keys()]) this.remove(id, true);
  }

  private remove(id: string, closePc: boolean): void {
    const entry = this.pending.get(id);
    if (!entry) return;
    this.pending.delete(id);
    if (closePc) entry.pc.close();
    this.changed();
  }

  private changed(): void {
    this.snapshot = [...this.pending.values()].map((p) => p.invite);
    for (const l of this.listeners) l();
  }
}

export interface GuestLink {
  /** The reply code to send back to the host. */
  code: string;
  /** Resolves when the host has pasted the reply and the link is open. */
  channel: Promise<Channel>;
  close(): void;
}

/** The guest's side: reads the host's invite code and makes the reply code. */
export async function answerInvite(app: string, inviteCode: string, options: RtcOptions = {}): Promise<GuestLink> {
  const offer = await decodeSignal(inviteCode);
  if (offer.kind !== 'offer') throw new SignalError('That is a reply code. Paste the invite code from the host.');
  if (offer.app !== app) throw new SignalError('That code is for a different game.');
  const pc = newConnection(options);
  const channel = new Promise<Channel>((resolve, reject) => {
    pc.ondatachannel = (e) => openChannel(pc, e.channel).then(resolve, reject);
    pc.addEventListener('connectionstatechange', () => {
      if (pc.connectionState === 'failed') reject(new Error('Could not connect. Both players may need to try a different network.'));
    });
  });
  channel.catch(() => {}); // the caller may never await it
  try {
    await pc.setRemoteDescription({ type: 'offer', sdp: offer.sdp });
    await pc.setLocalDescription(await pc.createAnswer());
    await gatherIce(pc, options.gatherTimeoutMs ?? 4000);
  } catch (e) {
    pc.close();
    throw e;
  }
  const sdp = pc.localDescription?.sdp;
  if (!sdp) {
    pc.close();
    throw new Error('Could not create a reply.');
  }
  const code = await encodeSignal({ kind: 'answer', app, invite: offer.invite, sdp });
  return { code, channel, close: () => pc.close() };
}
