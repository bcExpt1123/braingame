import type { SettingsFormProps } from '../../core/games/types';
import { CONTRASTS, START_DURATIONS, TRIAL_COUNTS, type RippleSweepsSettings } from './settings';

export function SettingsForm({ value, onChange, disabled }: SettingsFormProps<RippleSweepsSettings>) {
  return (
    <div className="form-grid">
      <fieldset className="field" disabled={disabled}>
        <legend>Starting duration</legend>
        <div className="segmented">
          {START_DURATIONS.map((ms) => (
            <label key={ms} className={value.startMs === ms ? 'active' : undefined}>
              <input type="radio" name="startMs" checked={value.startMs === ms} onChange={() => onChange({ ...value, startMs: ms })} />
              {ms} ms
            </label>
          ))}
        </div>
      </fieldset>
      <fieldset className="field" disabled={disabled}>
        <legend>Pattern contrast</legend>
        <div className="segmented">
          {CONTRASTS.map((c) => (
            <label key={c.id} className={value.contrast === c.id ? 'active' : undefined}>
              <input type="radio" name="contrast" checked={value.contrast === c.id} onChange={() => onChange({ ...value, contrast: c.id })} />
              {c.label}
            </label>
          ))}
        </div>
      </fieldset>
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
      <p className="muted small">Two ring patterns flash one after the other, each moving outward or inward. Pick the pattern (keys 1–4). Right answers make the patterns shorter.</p>
    </div>
  );
}
