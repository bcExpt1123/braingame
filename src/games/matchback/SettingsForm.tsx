import type { SettingsFormProps } from '../../core/games/types';
import { DURATIONS, SET_SIZES, type MatchBackSettings } from './settings';

export function SettingsForm({ value, onChange, disabled }: SettingsFormProps<MatchBackSettings>) {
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
        <legend>Different cards</legend>
        <div className="segmented">
          {SET_SIZES.map((n) => (
            <label key={n} className={value.setSize === n ? 'active' : undefined}>
              <input type="radio" name="setSize" checked={value.setSize === n} onChange={() => onChange({ ...value, setSize: n })} />
              {n}
            </label>
          ))}
        </div>
      </fieldset>
      <p className="muted small">
        Cards are dealt one at a time. Is each one the <strong>same as the card two before it</strong>? The first two are shown on their own. ←
        or No for different, → or Yes for the same.
      </p>
    </div>
  );
}
