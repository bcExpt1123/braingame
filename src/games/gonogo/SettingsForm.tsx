import type { SettingsFormProps } from '../../core/games/types';
import { GO_SHARES, STIMULUS_SETS, TRIAL_COUNTS, WINDOWS, type GoNoGoSettings } from './settings';

export function SettingsForm({ value, onChange, disabled }: SettingsFormProps<GoNoGoSettings>) {
  return (
    <div className="form-grid">
      <label className="field">
        <span>Trials</span>
        <select value={value.trials} disabled={disabled} onChange={(e) => onChange({ ...value, trials: Number(e.target.value) })}>
          {TRIAL_COUNTS.map((n) => (
            <option key={n} value={n}>
              {n} trials
            </option>
          ))}
        </select>
      </label>
      <fieldset className="field" disabled={disabled}>
        <legend>Items</legend>
        <div className="segmented">
          {STIMULUS_SETS.map((s) => (
            <label key={s.id} className={value.set === s.id ? 'active' : undefined} title={s.hint}>
              <input type="radio" name="set" checked={value.set === s.id} onChange={() => onChange({ ...value, set: s.id })} />
              {s.label}
            </label>
          ))}
        </div>
      </fieldset>
      <fieldset className="field" disabled={disabled}>
        <legend>Targets</legend>
        <div className="segmented">
          {GO_SHARES.map((p) => (
            <label key={p} className={value.goPct === p ? 'active' : undefined}>
              <input type="radio" name="goPct" checked={value.goPct === p} onChange={() => onChange({ ...value, goPct: p })} />
              {p}% of trials
            </label>
          ))}
        </div>
      </fieldset>
      <fieldset className="field" disabled={disabled}>
        <legend>Time to tap</legend>
        <div className="segmented">
          {WINDOWS.map((w) => (
            <label key={w.id} className={value.speed === w.id ? 'active' : undefined}>
              <input type="radio" name="speed" checked={value.speed === w.id} onChange={() => onChange({ ...value, speed: w.id })} />
              {w.label} ({w.windowMs / 1000} s)
            </label>
          ))}
        </div>
      </fieldset>
      <p className="muted small">
        {value.set === 'colors' ? 'Tap for the green circle; hold back on the red one.' : 'Tap for the star; hold back on every other shape.'} Tap the
        board, or press Space or J.
      </p>
    </div>
  );
}
