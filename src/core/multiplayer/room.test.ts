import { describe, expect, it } from 'vitest';
import { createChannelPair } from './channel';
import { parseWire } from './protocol';
import { HOST_ID, Room, type RoomMessage } from './room';

/** Lets queued in-memory deliveries run. */
const flush = async () => {
  for (let i = 0; i < 10; i++) await Promise.resolve();
};

function setup(guestNames: string[], now = () => 1000) {
  const host = Room.host<{ seed: number }>('Hana', { now });
  const guests = guestNames.map((name) => {
    const g = Room.guest<{ seed: number }>(name, { now });
    const [h, gc] = createChannelPair();
    host.addPeer(h);
    g.attachHost(gc);
    return g;
  });
  return { host, guests };
}

describe('Room', () => {
  it('welcomes guests and shares the player list', async () => {
    const { host, guests } = setup(['Ann', 'Bo']);
    await flush();
    expect(host.state.players.map((p) => p.name)).toEqual(['Hana', 'Ann', 'Bo']);
    for (const g of guests) {
      expect(g.state.status).toBe('open');
      expect(g.state.players.map((p) => p.name)).toEqual(['Hana', 'Ann', 'Bo']);
    }
    expect(guests[0].state.selfId).not.toBe(guests[1].state.selfId);
  });

  it('starts a round for everyone with a local countdown', async () => {
    let t = 1000;
    const { host, guests } = setup(['Ann'], () => t);
    await flush();
    const r = host.startRound({ seed: 42 }, 3000);
    t = 1500; // the guest's clock reads differently; start is relative to receipt
    await flush();
    expect(r.startAt).toBe(4000);
    expect(guests[0].state.round).toMatchObject({ id: r.id, config: { seed: 42 }, startAt: 4500 });
    expect(guests[0].state.round?.players).toEqual([HOST_ID, guests[0].state.selfId]);
    host.endRound();
    await flush();
    expect(guests[0].state.round).toBeNull();
  });

  it('relays game messages to every other player with the real sender', async () => {
    const { host, guests } = setup(['Ann', 'Bo']);
    await flush();
    const got: Record<string, RoomMessage[]> = { host: [], ann: [], bo: [] };
    host.onMessage((m) => got.host.push(m));
    guests[0].onMessage((m) => got.ann.push(m));
    guests[1].onMessage((m) => got.bo.push(m));

    guests[0].send('progress', { found: 3 });
    host.send('hi', 1);
    await flush();

    const ann = guests[0].state.selfId!;
    expect(got.host).toEqual([{ from: ann, type: 'progress', data: { found: 3 } }]);
    // Ann's message takes two hops (via the host), so it may arrive after the host's own.
    expect(got.bo).toHaveLength(2);
    expect(got.bo).toContainEqual({ from: ann, type: 'progress', data: { found: 3 } });
    expect(got.bo).toContainEqual({ from: HOST_ID, type: 'hi', data: 1 });
    expect(got.ann).toEqual([{ from: HOST_ID, type: 'hi', data: 1 }]); // never its own message
  });

  it('ignores a forged sender', async () => {
    const host = Room.host('H');
    const [h, g] = createChannelPair();
    host.addPeer(h);
    const seen: RoomMessage[] = [];
    host.onMessage((m) => seen.push(m));
    g.listen({ message: () => {}, close: () => {} });
    g.send(JSON.stringify({ t: 'hello', name: 'Eve' }));
    g.send(JSON.stringify({ t: 'app', from: HOST_ID, type: 'x' }));
    g.send(JSON.stringify({ t: 'start', round: { id: 9, players: [], countdownMs: 0 } })); // host-only
    await flush();
    expect(seen).toEqual([{ from: 'p1', type: 'x', data: undefined }]);
    expect(host.state.round).toBeNull();
  });

  it('tracks ready flags and resets them after a round', async () => {
    const { host, guests } = setup(['Ann']);
    await flush();
    guests[0].setReady(true);
    await flush();
    expect(host.state.players[1].ready).toBe(true);
    host.startRound({ seed: 1 });
    host.endRound();
    await flush();
    expect(host.state.players[1].ready).toBe(false);
    expect(guests[0].state.players[1].ready).toBe(false);
  });

  it('drops a guest that disconnects, and the others carry on', async () => {
    const { host, guests } = setup(['Ann', 'Bo']);
    await flush();
    host.startRound({ seed: 1 });
    guests[0].leave();
    await flush();
    expect(host.state.players.map((p) => p.name)).toEqual(['Hana', 'Bo']);
    expect(guests[1].state.players.map((p) => p.name)).toEqual(['Hana', 'Bo']);
    expect(guests[1].state.round).not.toBeNull();
    expect(guests[1].state.status).toBe('open');
  });

  it('closes the room for guests when the host leaves', async () => {
    const { host, guests } = setup(['Ann']);
    await flush();
    host.leave();
    await flush();
    expect(guests[0].state.status).toBe('closed');
    expect(guests[0].state.closedReason).toMatch(/host/i);
  });

  it('a guest joining mid-round waits for the next one', async () => {
    const { host } = setup(['Ann']);
    await flush();
    host.startRound({ seed: 1 });
    const late = Room.guest('Late');
    const [h, g] = createChannelPair();
    host.addPeer(h);
    late.attachHost(g);
    await flush();
    expect(late.state.busy).toBe(true);
    expect(late.state.round).toBeNull();
    host.endRound();
    await flush();
    expect(late.state.busy).toBe(false);
    host.startRound({ seed: 2 });
    await flush();
    expect(late.state.round?.config).toEqual({ seed: 2 });
  });
});

describe('parseWire', () => {
  it('drops malformed messages', () => {
    expect(parseWire('not json')).toBeNull();
    expect(parseWire('{"t":"nope"}')).toBeNull();
    expect(parseWire('{"t":"app"}')).toBeNull();
    expect(parseWire('[1]')).toBeNull();
  });
  it('cleans names', () => {
    expect(parseWire(JSON.stringify({ t: 'hello', name: '   ' }))).toEqual({ t: 'hello', name: 'Player' });
    expect(parseWire(JSON.stringify({ t: 'hello', name: 'x'.repeat(50) }))).toEqual({ t: 'hello', name: 'x'.repeat(20) });
  });
});
