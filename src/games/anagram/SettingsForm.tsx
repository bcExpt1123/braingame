import type { SettingsFormProps } from '../../core/games/types';
import { DURATIONS, START_LENGTHS, type AnagramSettings } from './settings';

export function SettingsForm({ value, onChange, disabled }: SettingsFormProps<AnagramSettings>) {
  return (
    <div className="form-grid">
      <label className="field">
        <span>Time</span>
        <select value={value.durationSec} disabled={disabled} onChange={(e) => onChange({ ...value, durationSec: Number(e.target.value) })}>
          {DURATIONS.map((n) => (
            <option key={n} value={n}>
              {n} seconds{n === 90 ? ' (classic)' : ''}
            </option>
          ))}
        </select>
      </label>
      <fieldset className="field" disabled={disabled}>
        <legend>First word</legend>
        <div className="segmented">
          {START_LENGTHS.map((n) => (
            <label key={n} className={value.startLength === n ? 'active' : undefined}>
              <input type="radio" name="startLength" checked={value.startLength === n} onChange={() => onChange({ ...value, startLength: n })} />
              {n} letters
            </label>
          ))}
        </div>
      </fieldset>
      <p className="muted small">
        Tap the tiles or type the letters. A full word is checked straight away. Backspace removes a letter, Esc clears,
        Space reshuffles, 1 gives a hint and 2 skips. Words get longer every 3 you solve.
      </p>
    </div>
  );
}
