import type { SettingsFormProps } from '../../core/games/types';
import { DURATIONS, SYMBOL_COUNTS, type SameLastOverdriveSettings } from './settings';

export function SettingsForm({ value, onChange, disabled }: SettingsFormProps<SameLastOverdriveSettings>) {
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
        <legend>Symbols</legend>
        <div className="segmented">
          {SYMBOL_COUNTS.map((n) => (
            <label key={n} className={value.symbols === n ? 'active' : undefined}>
              <input type="radio" name="symbols" checked={value.symbols === n} onChange={() => onChange({ ...value, symbols: n })} />
              {n}
            </label>
          ))}
        </div>
      </fieldset>
      <p className="muted small">
        Is each symbol the same as the <strong>last</strong> one, the same as the one <strong>before that</strong>, or <strong>neither</strong>? You
        have 2 s for each. ← / 1 last, ↓ / 2 two back, → / 3 neither. If it matches both, it counts as the last one.
      </p>
    </div>
  );
}
