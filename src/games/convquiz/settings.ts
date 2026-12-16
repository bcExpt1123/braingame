import type { Level } from './conversations';

export type LevelSetting = Level | 'mixed';
export const LEVEL_SETTINGS: { id: LevelSetting; label: string }[] = [
  { id: 'easy', label: 'Easy' },
  { id: 'medium', label: 'Medium' },
  { id: 'hard', label: 'Hard' },
  { id: 'mixed', label: 'Mixed' },
];
export const CONVERSATION_COUNTS = [3, 5, 8] as const;

/** text: read the transcript; both: hear it while the transcript follows along; audio: hear it only. */
export type ShowMode = 'text' | 'both' | 'audio';
export const SHOW_MODES: { id: ShowMode; label: string }[] = [
  { id: 'text', label: 'Transcript' },
  { id: 'both', label: 'Transcript + audio' },
  { id: 'audio', label: 'Audio only' },
];

export interface ConvQuizSettings {
  level: LevelSetting;
  conversations: number;
  show: ShowMode;
}

export const DEFAULT_SETTINGS: ConvQuizSettings = {
  level: 'easy',
  conversations: 5,
  show: 'text',
};

export function normalizeSettings(raw: unknown): ConvQuizSettings {
  const r = (raw && typeof raw === 'object' ? raw : {}) as Record<string, unknown>;
  const n = Number(r.conversations);
  return {
    level: LEVEL_SETTINGS.some((l) => l.id === r.level) ? (r.level as LevelSetting) : DEFAULT_SETTINGS.level,
    conversations: (CONVERSATION_COUNTS as readonly number[]).includes(n) ? n : DEFAULT_SETTINGS.conversations,
    show: SHOW_MODES.some((m) => m.id === r.show) ? (r.show as ShowMode) : DEFAULT_SETTINGS.show,
  };
}

export const showLabel = (m: ShowMode) => SHOW_MODES.find((s) => s.id === m)?.label ?? m;

export function describeSettings(s: ConvQuizSettings): string {
  return `${s.level} · ${s.conversations} conversations · ${showLabel(s.show).toLowerCase()}`;
}
