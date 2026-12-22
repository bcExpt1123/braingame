import type { SettingsFormProps } from '../../core/games/types';
import { FREQUENCIES, TRIAL_COUNTS, VARIABILITIES, type HoldTargetSettings } from './settings';

export function SettingsForm({ value, onChange, disabled }: SettingsFormProps<HoldTargetSettings>) {
  return (
    <div className="form-grid">
      <label className="field">
        <span>Trials</span>
        <select value={value.trials} disabled={disabled} onChange={(e) => onChange({ ...value, trials: Number(e.target.value) })}>
          {TRIAL_COUNTS.map((t) => (
            <option key={t} value={t}>
              {t}
            </option>
          ))}
        </select>
      </label>
      <fieldset className="field" disabled={disabled}>
        <legend>Target shows up</legend>
        <div className="segmented">
          {FREQUENCIES.map((f) => (
            <label key={f.id} className={value.frequency === f.id ? 'active' : undefined}>
              <input type="radio" name="frequency" checked={value.frequency === f.id} onChange={() => onChange({ ...value, frequency: f.id })} />
              {f.label} ({f.pct}%)
            </label>
          ))}
        </div>
      </fieldset>
      <fieldset className="field" disabled={disabled}>
        <legend>Timing</legend>
        <div className="segmented">
          {VARIABILITIES.map((v) => (
            <label key={v.id} className={value.variability === v.id ? 'active' : undefined} title={v.minMs === v.maxMs ? `Every ${v.minMs / 1000} s` : `${v.minMs / 1000}–${v.maxMs / 1000} s between images`}>
              <input type="radio" name="variability" checked={value.variability === v.id} onChange={() => onChange({ ...value, variability: v.id })} />
              {v.label}
            </label>
          ))}
        </div>
      </fieldset>
      <p className="muted small">Remember the target. Then press Space (or tap) for every image except the target. Rare targets and uneven timing make it easy to press on autopilot.</p>
    </div>
  );
}
