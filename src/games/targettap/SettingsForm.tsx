import type { SettingsFormProps } from '../../core/games/types';
import { DURATIONS, SIZES, type TargetTapSettings } from './settings';

export function SettingsForm({ value, onChange, disabled }: SettingsFormProps<TargetTapSettings>) {
  return (
    <div className="form-grid">
      <fieldset className="field" disabled={disabled}>
        <legend>Target size</legend>
        <div className="segmented">
          {SIZES.map((s) => (
            <label key={s.id} className={value.size === s.id ? 'active' : undefined}>
              <input type="radio" name="size" checked={value.size === s.id} onChange={() => onChange({ ...value, size: s.id })} />
              {s.label}
            </label>
          ))}
        </div>
      </fieldset>
      <fieldset className="field" disabled={disabled}>
        <legend>Round</legend>
        <div className="segmented">
          {DURATIONS.map((d) => (
            <label key={d} className={value.durationSec === d ? 'active' : undefined}>
              <input type="radio" name="durationSec" checked={value.durationSec === d} onChange={() => onChange({ ...value, durationSec: d })} />
              {d} s
            </label>
          ))}
        </div>
      </fieldset>
      <label className="check">
        <input type="checkbox" checked={value.decoys} disabled={disabled} onChange={(e) => onChange({ ...value, decoys: e.target.checked })} />
        Decoys: red ✕ targets you must not hit
      </label>
      <p className="muted small">
        Tap or click each target before it shrinks away. Hits in a row make targets smaller, quicker and farther apart; letting one go makes them
        easier again. Works with mouse, touch and pen.
      </p>
    </div>
  );
}
