import { describe, expect, it } from 'vitest';
import { resolvePlayerKey, TWO_PLAYER_KEYMAPS } from './localKeys';
import { raceOver, rankRace } from './race';
import { decodeSignal, encodeSignal, type SignalData } from './signal';

const key = (code: string, repeat = false) => ({ code, repeat, ctrlKey: false, metaKey: false, altKey: false });

describe('connection codes', () => {
  const data: SignalData = { kind: 'offer', app: 'schulte', invite: 'abc', sdp: 'v=0\r\no=- 1 2 IN IP4 127.0.0.1\r\n'.repeat(20) };

  it('round-trips, compressed', async () => {
    const code = await encodeSignal(data);
    expect(code.startsWith('bg1z.')).toBe(true);
    expect(code.length).toBeLessThan(JSON.stringify(data).length);
    expect(await decodeSignal(code)).toEqual(data);
  });

  it('survives line breaks and spaces added when pasting', async () => {
    const code = await encodeSignal(data);
    const mangled = `  ${code.slice(0, 30)}\n${code.slice(30, 60)} \r\n${code.slice(60)}  `;
    expect(await decodeSignal(mangled)).toEqual(data);
  });

  it('explains bad codes', async () => {
    await expect(decodeSignal('hello')).rejects.toThrow(/connection code/);
    const code = await encodeSignal(data);
    await expect(decodeSignal(code.slice(0, -10))).rejects.toThrow(/incomplete or damaged/);
  });
});

describe('rankRace', () => {
  it('ranks finishers by time, then progress, then leavers', () => {
    const ranked = rankRace([
      { id: 'a', name: 'A', progress: 10, errors: 0 },
      { id: 'b', name: 'B', progress: 25, errors: 3, finishedMs: 20_000 },
      { id: 'c', name: 'C', progress: 25, errors: 0, finishedMs: 18_000 },
      { id: 'd', name: 'D', progress: 20, errors: 0, left: true },
      { id: 'e', name: 'E', progress: 10, errors: 2 },
      { id: 'f', name: 'F', progress: 12, errors: 9 },
    ]);
    expect(ranked.map((e) => e.id)).toEqual(['c', 'b', 'f', 'a', 'e', 'd']);
  });

  it('is over when everyone still here has finished', () => {
    expect(raceOver([{ id: 'a', name: 'A', progress: 9, errors: 0, finishedMs: 1 }, { id: 'b', name: 'B', progress: 2, errors: 0 }])).toBe(false);
    expect(raceOver([{ id: 'a', name: 'A', progress: 9, errors: 0, finishedMs: 1 }, { id: 'b', name: 'B', progress: 2, errors: 0, left: true }])).toBe(true);
    expect(raceOver([])).toBe(false);
  });
});

describe('local player keys', () => {
  it('splits the keyboard between two players by physical key', () => {
    expect(resolvePlayerKey(TWO_PLAYER_KEYMAPS, key('KeyW'))).toEqual({ player: 0, action: 'up' });
    expect(resolvePlayerKey(TWO_PLAYER_KEYMAPS, key('Space'))).toEqual({ player: 0, action: 'select' });
    expect(resolvePlayerKey(TWO_PLAYER_KEYMAPS, key('ArrowLeft'))).toEqual({ player: 1, action: 'left' });
    expect(resolvePlayerKey(TWO_PLAYER_KEYMAPS, key('NumpadEnter'))).toEqual({ player: 1, action: 'select' });
    expect(resolvePlayerKey(TWO_PLAYER_KEYMAPS, key('KeyQ'))).toBeNull();
  });

  it('repeats moves but not picks when a key is held', () => {
    expect(resolvePlayerKey(TWO_PLAYER_KEYMAPS, key('KeyD', true))).toEqual({ player: 0, action: 'right' });
    expect(resolvePlayerKey(TWO_PLAYER_KEYMAPS, key('Enter', true))).toBeNull();
  });

  it('ignores shortcuts with modifiers', () => {
    expect(resolvePlayerKey(TWO_PLAYER_KEYMAPS, { ...key('KeyS'), ctrlKey: true })).toBeNull();
  });
});

describe('module boundaries', () => {
  it('never imports game code, so any game can reuse it', () => {
    const sources = import.meta.glob<string>('./*.{ts,tsx}', { query: '?raw', import: 'default', eager: true });
    expect(Object.keys(sources).length).toBeGreaterThan(5);
    for (const [file, src] of Object.entries(sources)) {
      expect(src, file).not.toMatch(/from ['"][^'"]*games\/(?!types)/);
    }
  });
});
