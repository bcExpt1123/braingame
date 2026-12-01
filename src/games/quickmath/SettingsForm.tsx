import type { SettingsFormProps } from '../../core/games/types';
import { DURATIONS, MAX_START_LEVEL, MIN_LEVEL, MODES, type QuickMathSettings } from './settings';

export function SettingsForm({ value, onChange, disabled }: SettingsFormProps<QuickMathSettings>) {
  const levels = Array.from({ length: MAX_START_LEVEL - MIN_LEVEL + 1 }, (_, i) => MIN_LEVEL + i);
  return (
    <div className="form-grid">
      <fieldset className="field" disabled={disabled}>
        <legend>Mode</legend>
        <div className="segmented">
          {MODES.map((m) => (
            <label key={m.id} className={value.mode === m.id ? 'active' : undefined} title={m.name}>
              <input type="radio" name="mode" aria-label={m.name} checked={value.mode === m.id} onChange={() => onChange({ ...value, mode: m.id })} />
              {m.label}
            </label>
          ))}
        </div>
      </fieldset>
      <label className="field">
        <span>Time</span>
        <select value={value.durationSec} disabled={disabled} onChange={(e) => onChange({ ...value, durationSec: Number(e.target.value) })}>
          {DURATIONS.map((n) => (
            <option key={n} value={n}>
              {n} seconds{n === 60 ? ' (classic)' : ''}
            </option>
          ))}
        </select>
      </label>
      <fieldset className="field" disabled={disabled}>
        <legend>Starting level</legend>
        <div className="segmented">
          {levels.map((n) => (
            <label key={n} className={value.startLevel === n ? 'active' : undefined}>
              <input type="radio" name="startLevel" checked={value.startLevel === n} onChange={() => onChange({ ...value, startLevel: n })} />
              {n}
            </label>
          ))}
        </div>
      </fieldset>
      <p className="muted small">
        Type the answer with the keypad or your keyboard. A right answer is taken as soon as it is typed; press Enter to
        submit a different one. Problems get harder every 4 correct answers.
      </p>
    </div>
  );
}
