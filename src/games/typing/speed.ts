import { readJSON, writeJSON } from '../../core/storage/localStore';

/** How typing speed is shown: words per minute, or key presses per minute or per second. */
export const SPEED_UNITS = ['wpm', 'kpm', 'kps'] as const;
export type SpeedUnit = (typeof SPEED_UNITS)[number];

export const SPEED_LABEL: Record<SpeedUnit, string> = { wpm: 'WPM', kpm: 'keys/min', kps: 'keys/s' };
export const SPEED_TITLE: Record<SpeedUnit, string> = {
  wpm: 'Words per minute: 5 keystrokes count as a word',
  kpm: 'Keys per minute: right key presses (letters, digits, spaces; romaji or pinyin letters for Chinese and Japanese)',
  kps: 'Keys per second: right key presses each second',
};

/** Speed for `keys` keystrokes over `elapsedMs` (at least 1 s, so the first key isn't a spike). */
export function speed(keys: number, elapsedMs: number, unit: SpeedUnit): number {
  const sec = Math.max(elapsedMs, 1000) / 1000;
  if (unit === 'kps') return Math.round((keys / sec) * 10) / 10;
  if (unit === 'kpm') return Math.round((keys / sec) * 60);
  return Math.round((keys / 5 / sec) * 60);
}

/** "42 WPM", "210 keys/min", "3.5 keys/s". */
export function speedText(keys: number, elapsedMs: number, unit: SpeedUnit): string {
  const v = speed(keys, elapsedMs, unit);
  return `${unit === 'kps' ? v.toFixed(1) : v} ${SPEED_LABEL[unit]}`;
}

const KEY = 'typing:speedUnit';

/** The unit picked last time, kept in this browser (a display choice, not a game setting). */
export function loadSpeedUnit(): SpeedUnit {
  const v = readJSON<unknown>(KEY, 'wpm');
  return SPEED_UNITS.includes(v as SpeedUnit) ? (v as SpeedUnit) : 'wpm';
}

export function saveSpeedUnit(unit: SpeedUnit): void {
  writeJSON(KEY, unit);
}
