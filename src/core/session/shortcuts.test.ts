import { describe, expect, it } from 'vitest';
import { shortcutAction } from './shortcuts';

const key = (k: string, mods: Partial<{ ctrlKey: boolean; metaKey: boolean; altKey: boolean; repeat: boolean }> = {}) => ({
  key: k,
  ctrlKey: false,
  metaKey: false,
  altKey: false,
  repeat: false,
  ...mods,
});

describe('shortcutAction', () => {
  it('starts a game from any status, case-insensitively', () => {
    for (const s of ['idle', 'running', 'paused', 'finished', 'stopped'] as const) {
      expect(shortcutAction(key('n'), s, false)).toBe('start');
      expect(shortcutAction(key('N'), s, false)).toBe('start');
    }
  });

  it('toggles pause with P and pauses with Esc only while running', () => {
    expect(shortcutAction(key('p'), 'running', false)).toBe('pause');
    expect(shortcutAction(key('p'), 'paused', false)).toBe('resume');
    expect(shortcutAction(key('p'), 'idle', false)).toBeNull();
    expect(shortcutAction(key('Escape'), 'running', false)).toBe('pause');
    expect(shortcutAction(key('Escape'), 'paused', false)).toBeNull();
  });

  it('stops only an active game', () => {
    expect(shortcutAction(key('x'), 'running', false)).toBe('stop');
    expect(shortcutAction(key('x'), 'paused', false)).toBe('stop');
    expect(shortcutAction(key('x'), 'finished', false)).toBeNull();
  });

  it('opens settings only when no game is in progress', () => {
    expect(shortcutAction(key('s'), 'idle', false)).toBe('settings');
    expect(shortcutAction(key('s'), 'finished', false)).toBe('settings');
    expect(shortcutAction(key('s'), 'running', false)).toBeNull();
  });

  it('toggles help with ?', () => {
    expect(shortcutAction(key('?'), 'running', false)).toBe('help');
  });

  it('ignores modified and repeated keys', () => {
    expect(shortcutAction(key('n', { ctrlKey: true }), 'idle', false)).toBeNull();
    expect(shortcutAction(key('n', { metaKey: true }), 'idle', false)).toBeNull();
    expect(shortcutAction(key('n', { altKey: true }), 'idle', false)).toBeNull();
    expect(shortcutAction(key('p', { repeat: true }), 'running', false)).toBeNull();
  });

  it('leaves form fields alone except for Esc', () => {
    expect(shortcutAction(key('n'), 'idle', true)).toBeNull();
    expect(shortcutAction(key('s'), 'idle', true)).toBeNull();
    expect(shortcutAction(key('Escape'), 'idle', true)).toBe('leaveField');
  });

  it('ignores other keys', () => {
    expect(shortcutAction(key('ArrowUp'), 'running', false)).toBeNull();
    expect(shortcutAction(key('Enter'), 'running', false)).toBeNull();
  });
});
