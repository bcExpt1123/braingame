import { beforeEach, describe, expect, it, vi } from 'vitest';

/** A stand-in for the PeerJS server: ids register here, connections link two fakes. */
const registry = new Map<string, FakePeer>();
let serverDown = false;

type Handler = (...args: any[]) => void;
class Emitter {
  private handlers = new Map<string, Handler[]>();
  on(ev: string, h: Handler) {
    this.handlers.set(ev, [...(this.handlers.get(ev) ?? []), h]);
    return this;
  }
  once(ev: string, h: Handler) {
    const wrap: Handler = (...a) => {
      this.handlers.set(ev, (this.handlers.get(ev) ?? []).filter((x) => x !== wrap));
      h(...a);
    };
    return this.on(ev, wrap);
  }
  emit(ev: string, ...a: unknown[]) {
    for (const h of this.handlers.get(ev) ?? []) h(...a);
  }
}

class FakeConn extends Emitter {
  other!: FakeConn;
  send(d: unknown) {
    queueMicrotask(() => this.other.emit('data', d));
  }
  close() {
    queueMicrotask(() => {
      this.emit('close');
      this.other.emit('close');
    });
  }
}

class FakePeer extends Emitter {
  destroyed = false;
  constructor(idOrOptions?: unknown) {
    super();
    const id = typeof idOrOptions === 'string' ? idOrOptions : `guest-${Math.random()}`;
    queueMicrotask(() => {
      if (serverDown) return this.emit('error', { type: 'network' });
      if (registry.has(id)) return this.emit('error', { type: 'unavailable-id' });
      registry.set(id, this);
      this.emit('open', id);
    });
  }
  connect(id: string) {
    const mine = new FakeConn();
    const theirs = new FakeConn();
    mine.other = theirs;
    theirs.other = mine;
    queueMicrotask(() => {
      const host = registry.get(id);
      if (!host) return this.emit('error', { type: 'peer-unavailable' });
      host.emit('connection', theirs);
      theirs.emit('open');
      mine.emit('open');
    });
    return mine;
  }
  disconnect() {}
  reconnect() {}
  destroy() {
    this.destroyed = true;
    for (const [k, v] of registry) if (v === this) registry.delete(k);
  }
}

vi.mock('peerjs', () => ({ Peer: FakePeer }));

const { brokerPeerId, hostWithCode, joinWithCode, parseRoomCode, randomRoomCode } = await import('./broker');

beforeEach(() => {
  registry.clear();
  serverDown = false;
});

describe('room codes', () => {
  it('are 4 digits, zero-padded', () => {
    expect(randomRoomCode(() => 0)).toBe('0000');
    expect(randomRoomCode(() => 0.0427)).toBe('0427');
    expect(randomRoomCode(() => 0.99999)).toBe('9999');
  });
  it('parses what people type', () => {
    expect(parseRoomCode(' 48-21 ')).toBe('4821');
    expect(parseRoomCode('482')).toBeNull();
    expect(parseRoomCode('48a1')).toBeNull();
  });
  it('namespaces the server id by game', () => {
    expect(brokerPeerId('schulte', '0427')).toBe('braingame-schulte-0427');
  });
});

describe('hosting and joining by code', () => {
  it('connects a guest to the host and passes messages both ways', async () => {
    const hostChannels: import('./channel').Channel[] = [];
    const hosted = await hostWithCode('schulte', (ch) => hostChannels.push(ch));
    expect(hosted.code).toMatch(/^\d{4}$/);
    const joined = await joinWithCode('schulte', hosted.code);
    await new Promise((r) => setTimeout(r));
    expect(hostChannels).toHaveLength(1);
    const got: string[] = [];
    hostChannels[0].listen({ message: (t) => got.push(t), close: () => {} });
    joined.channel.send('hello');
    await new Promise((r) => setTimeout(r));
    expect(got).toEqual(['hello']);
  });

  it('picks another code when one is taken', async () => {
    const spy = vi.spyOn(Math, 'random').mockReturnValueOnce(0.1234).mockReturnValueOnce(0.1234).mockReturnValueOnce(0.5678);
    const first = await hostWithCode('schulte', () => {});
    const second = await hostWithCode('schulte', () => {});
    spy.mockRestore();
    expect(first.code).toBe('1234');
    expect(second.code).toBe('5678');
  });

  it('explains a wrong code', async () => {
    await expect(joinWithCode('schulte', '0001')).rejects.toThrow('No room with code 0001');
  });

  it('marks a dead server as unreachable, so the lobby offers long codes', async () => {
    serverDown = true;
    await expect(hostWithCode('schulte', () => {})).rejects.toMatchObject({ unreachable: true });
  });

  it("doesn't mix games that use the same code", async () => {
    const hosted = await hostWithCode('schulte', () => {});
    await expect(joinWithCode('stroop', hosted.code)).rejects.toThrow(/No room/);
  });
});
