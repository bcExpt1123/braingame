import type { SettingsFormProps } from '../../core/games/types';
import { CONFLICT_RATES, DURATIONS, MAX_COLORS, MIN_COLORS, type MeaningInkSettings } from './settings';

const COLOR_COUNTS = Array.from({ length: MAX_COLORS - MIN_COLORS + 1 }, (_, i) => MIN_COLORS + i);

export function SettingsForm({ value, onChange, disabled }: SettingsFormProps<MeaningInkSettings>) {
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
      <fieldset className="field" disabled={disabled}>
        <legend>Conflict (word ≠ ink)</legend>
        <div className="segmented">
          {CONFLICT_RATES.map((p) => (
            <label key={p} className={value.conflictPct === p ? 'active' : undefined}>
              <input type="radio" name="conflictPct" checked={value.conflictPct === p} onChange={() => onChange({ ...value, conflictPct: p })} />
              {p}%
            </label>
          ))}
        </div>
      </fieldset>
      <p className="muted small">
        Does the <strong>meaning</strong> of the left word match the <strong>ink color</strong> of the right word? Ignore what the right word says.
        ← or No for different, → or Yes for a match.
      </p>
    </div>
  );
}
