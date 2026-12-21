import type { SettingsFormProps } from '../../core/games/types';
import { DURATIONS, GRID_SIZES, type SamePlaceSettings } from './settings';

export function SettingsForm({ value, onChange, disabled }: SettingsFormProps<SamePlaceSettings>) {
  return (
    <div className="form-grid">
      <fieldset className="field" disabled={disabled}>
        <legend>Time</legend>
        <div className="segmented">
          {DURATIONS.map((d) => (
            <label key={d} className={value.durationSec === d ? 'active' : undefined}>
              <input type="radio" name="durationSec" checked={value.durationSec === d} onChange={() => onChange({ ...value, durationSec: d })} />
              {d} s
            </label>
          ))}
        </div>
      </fieldset>
      <fieldset className="field" disabled={disabled}>
        <legend>Grid</legend>
        <div className="segmented">
          {GRID_SIZES.map((n) => (
            <label key={n} className={value.grid === n ? 'active' : undefined}>
              <input type="radio" name="grid" checked={value.grid === n} onChange={() => onChange({ ...value, grid: n })} />
              {n}×{n}
            </label>
          ))}
        </div>
      </fieldset>
      <label className="check">
        <input type="checkbox" checked={value.distractors} disabled={disabled} onChange={(e) => onChange({ ...value, distractors: e.target.checked })} />
        Distractor shapes: the shape and color change too
      </label>
      <p className="muted small">
        Is each shape in the <strong>same spot</strong> as the one just before it, whatever its shape? Answer as fast as you can: ← or the No button for
        a different spot, → or the Yes button for the same spot.
      </p>
    </div>
  );
}
