export type ReminderType = 'card' | 'time' | 'mixed';
export type CardSpeed = 'slow' | 'normal' | 'fast';

export const REMINDER_COUNTS = [1, 2, 3, 4] as const;
export const REMINDER_TYPES: readonly ReminderType[] = ['card', 'time', 'mixed'];
export const ROUND_MINUTES = [2, 3, 4, 5] as const;
export const CARD_SPEEDS: readonly CardSpeed[] = ['slow', 'normal', 'fast'];

export interface RememberToSettings {
  reminders: number;
  type: ReminderType;
  minutes: number;
  speed: CardSpeed;
}

export const DEFAULT_SETTINGS: RememberToSettings = { reminders: 2, type: 'mixed', minutes: 3, speed: 'normal' };

export function normalizeSettings(raw: unknown): RememberToSettings {
  const r = (raw && typeof raw === 'object' ? raw : {}) as Record<string, unknown>;
  const n = Number(r.reminders);
  const m = Number(r.minutes);
  return {
    reminders: (REMINDER_COUNTS as readonly number[]).includes(n) ? n : DEFAULT_SETTINGS.reminders,
    type: REMINDER_TYPES.includes(r.type as ReminderType) ? (r.type as ReminderType) : DEFAULT_SETTINGS.type,
    minutes: (ROUND_MINUTES as readonly number[]).includes(m) ? m : DEFAULT_SETTINGS.minutes,
    speed: CARD_SPEEDS.includes(r.speed as CardSpeed) ? (r.speed as CardSpeed) : DEFAULT_SETTINGS.speed,
  };
}

export function describeSettings(s: RememberToSettings): string {
  return `${s.reminders} reminder${s.reminders === 1 ? '' : 's'} · ${s.type} · ${s.minutes} min · ${s.speed} cards`;
}
