import type { SettingsFormProps } from '../../core/games/types';
import { DURATIONS, MIN_LENGTHS, SIZES, type LetterGrabSettings } from './settings';

export function SettingsForm({ value, onChange, disabled }: SettingsFormProps<LetterGrabSettings>) {
  return (
    <div className="form-grid">
      <fieldset className="field" disabled={disabled}>
        <legend>Grid</legend>
        <div className="segmented">
          {SIZES.map((n) => (
            <label key={n} className={value.size === n ? 'active' : undefined}>
              <input type="radio" name="size" checked={value.size === n} onChange={() => onChange({ ...value, size: n })} />
              {n}×{n}
            </label>
          ))}
        </div>
      </fieldset>
      <label className="field">
        <span>Time</span>
        <select value={value.durationSec} disabled={disabled} onChange={(e) => onChange({ ...value, durationSec: Number(e.target.value) as LetterGrabSettings['durationSec'] })}>
          {DURATIONS.map((d) => (
            <option key={d} value={d}>
              {d} seconds
            </option>
          ))}
        </select>
      </label>
      <fieldset className="field" disabled={disabled}>
        <legend>Shortest word</legend>
        <div className="segmented">
          {MIN_LENGTHS.map((n) => (
            <label key={n} className={value.minLength === n ? 'active' : undefined}>
              <input type="radio" name="minLength" checked={value.minLength === n} onChange={() => onChange({ ...value, minLength: n })} />
              {n} letters
            </label>
          ))}
        </div>
      </fieldset>
      <p className="muted small">
        Spell words by dragging through neighboring letters, diagonals included. Each letter can be used once per word. Every grid holds plenty of
        words; the ones you missed are shown at the end.
      </p>
    </div>
  );
}
