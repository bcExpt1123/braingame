import type { SettingsFormProps } from '../../core/games/types';
import { COLOR_COUNTS, DURATIONS, PICTURE_COUNTS, type MatchBackOverdriveSettings } from './settings';

export function SettingsForm({ value, onChange, disabled }: SettingsFormProps<MatchBackOverdriveSettings>) {
  return (
    <div className="form-grid">
      <label className="field">
        <span>Time</span>
        <select value={value.durationSec} disabled={disabled} onChange={(e) => onChange({ ...value, durationSec: Number(e.target.value) })}>
          {DURATIONS.map((d) => (
            <option key={d} value={d}>
              {d} seconds
            </option>
          ))}
        </select>
      </label>
      <fieldset className="field" disabled={disabled}>
        <legend>Pictures</legend>
        <div className="segmented">
          {PICTURE_COUNTS.map((n) => (
            <label key={n} className={value.pictures === n ? 'active' : undefined}>
              <input type="radio" name="pictures" checked={value.pictures === n} onChange={() => onChange({ ...value, pictures: n })} />
              {n}
            </label>
          ))}
        </div>
      </fieldset>
      <fieldset className="field" disabled={disabled}>
        <legend>Colors</legend>
        <div className="segmented">
          {COLOR_COUNTS.map((n) => (
            <label key={n} className={value.colors === n ? 'active' : undefined}>
              <input type="radio" name="colors" checked={value.colors === n} onChange={() => onChange({ ...value, colors: n })} />
              {n}
            </label>
          ))}
        </div>
      </fieldset>
      <p className="muted small">
        Each card has a picture and a color. Compare it with the card <strong>two before</strong>: same picture (1), same color (2), both (3) or
        neither (4)? Keys or the four buttons.
      </p>
    </div>
  );
}
