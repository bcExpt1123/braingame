import { describe, expect, it } from 'vitest';
import { loadSpeedUnit, speed, speedText } from './speed';

describe('typing speed units', () => {
  it('turns keystrokes into WPM, keys per minute and keys per second', () => {
    // 300 keystrokes in a minute: 60 WPM, 300 keys/min, 5 keys/s.
    expect(speed(300, 60000, 'wpm')).toBe(60);
    expect(speed(300, 60000, 'kpm')).toBe(300);
    expect(speed(300, 60000, 'kps')).toBe(5);
    // 100 keystrokes in 30 s.
    expect(speed(100, 30000, 'wpm')).toBe(40);
    expect(speed(100, 30000, 'kpm')).toBe(200);
    expect(speed(100, 30000, 'kps')).toBe(3.3);
  });
  it('counts at least one second, so the first keys are not a spike', () => {
    expect(speed(3, 100, 'kps')).toBe(3);
    expect(speed(0, 0, 'wpm')).toBe(0);
  });
  it('formats with the unit, one decimal for keys per second', () => {
    expect(speedText(300, 60000, 'wpm')).toBe('60 WPM');
    expect(speedText(300, 60000, 'kpm')).toBe('300 keys/min');
    expect(speedText(300, 60000, 'kps')).toBe('5.0 keys/s');
  });
  it('falls back to WPM when nothing (or storage) is available', () => {
    expect(loadSpeedUnit()).toBe('wpm');
  });
});
