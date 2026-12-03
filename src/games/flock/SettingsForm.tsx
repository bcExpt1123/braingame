import type { SettingsFormProps } from '../../core/games/types';
import { DIRECTION_SETS, INCONGRUENT_SHARES, MOTIONS, RESPONSE_MS, TRIAL_COUNTS, type FlockSettings } from './settings';

export function SettingsForm({ value, onChange, disabled }: SettingsFormProps<FlockSettings>) {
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
        <legend>Directions</legend>
        <div className="segmented">
          {DIRECTION_SETS.map((d) => (
            <label key={d.id} className={value.directions === d.id ? 'active' : undefined} title={d.hint}>
              <input type="radio" name="directions" checked={value.directions === d.id} onChange={() => onChange({ ...value, directions: d.id })} />
              {d.label}
            </label>
          ))}
        </div>
      </fieldset>
      <fieldset className="field" disabled={disabled}>
        <legend>Outer arrows point another way</legend>
        <div className="segmented">
          {INCONGRUENT_SHARES.map((p) => (
            <label key={p} className={value.incongruentPct === p ? 'active' : undefined}>
              <input type="radio" name="incongruentPct" checked={value.incongruentPct === p} onChange={() => onChange({ ...value, incongruentPct: p })} />
              {p}% of trials
            </label>
          ))}
        </div>
      </fieldset>
      <fieldset className="field" disabled={disabled}>
        <legend>Arrows</legend>
        <div className="segmented">
          {MOTIONS.map((m) => (
            <label key={m.id} className={value.motion === m.id ? 'active' : undefined} title={m.hint}>
              <input type="radio" name="motion" checked={value.motion === m.id} onChange={() => onChange({ ...value, motion: m.id })} />
              {m.label}
            </label>
          ))}
        </div>
      </fieldset>
      <p className="muted small">
        Answer the way the <strong>middle</strong> arrow points and ignore the others{value.motion === 'moving' ? ', and which way the group drifts' : ''}.
        Arrow keys or the buttons answer; you have {RESPONSE_MS / 1000} s per trial.
      </p>
    </div>
  );
}
