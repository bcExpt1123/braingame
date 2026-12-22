import type { SettingsFormProps } from '../../core/games/types';
import { CONVERSATION_COUNTS, LEVEL_SETTINGS, SHOW_MODES, type ConvQuizSettings } from './settings';
import { speechSupported } from './speech';

const LEVEL_HELP = {
  easy: 'Everything you need is said outright.',
  medium: 'Some answers need two lines put together.',
  hard: 'People hint, refuse politely, joke or hide how they feel: answer what they mean.',
  mixed: 'Easy, then medium, then hard.',
} as const;

export function SettingsForm({ value, onChange, disabled }: SettingsFormProps<ConvQuizSettings>) {
  const canSpeak = speechSupported();
  return (
    <div className="form-grid">
      <fieldset className="field" disabled={disabled}>
        <legend>Difficulty</legend>
        <div className="segmented">
          {LEVEL_SETTINGS.map((l) => (
            <label key={l.id} className={value.level === l.id ? 'active' : undefined}>
              <input type="radio" name="level" checked={value.level === l.id} onChange={() => onChange({ ...value, level: l.id })} />
              {l.label}
            </label>
          ))}
        </div>
      </fieldset>
      <fieldset className="field" disabled={disabled}>
        <legend>Conversations</legend>
        <div className="segmented">
          {CONVERSATION_COUNTS.map((n) => (
            <label key={n} className={value.conversations === n ? 'active' : undefined}>
              <input type="radio" name="conversations" checked={value.conversations === n} onChange={() => onChange({ ...value, conversations: n })} />
              {n}
            </label>
          ))}
        </div>
      </fieldset>
      <fieldset className="field" disabled={disabled}>
        <legend>Show</legend>
        <div className="segmented">
          {SHOW_MODES.map((m) => (
            <label key={m.id} className={value.show === m.id ? 'active' : undefined}>
              <input type="radio" name="show" checked={value.show === m.id} onChange={() => onChange({ ...value, show: m.id })} />
              {m.label}
            </label>
          ))}
        </div>
      </fieldset>
      <p className="muted small">
        {LEVEL_HELP[value.level]} Three questions per conversation; the conversation is hidden while you answer.
        {value.show !== 'text' && !canSpeak && ' This browser can’t read aloud, so the conversation will be shown as text.'}
      </p>
    </div>
  );
}
