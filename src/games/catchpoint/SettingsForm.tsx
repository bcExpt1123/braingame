import type { SettingsFormProps } from '../../core/games/types';
import { COVERS, TRIAL_COUNTS, type CatchPointSettings } from './settings';

export function SettingsForm({ value, onChange, disabled }: SettingsFormProps<CatchPointSettings>) {
  return (
    <div className="form-grid">
      <fieldset className="field" disabled={disabled}>
        <legend>Cover</legend>
        <div className="segmented">
          {COVERS.map((c) => (
            <label key={c.id} className={value.cover === c.id ? 'active' : undefined} title={c.hint}>
              <input type="radio" name="cover" checked={value.cover === c.id} onChange={() => onChange({ ...value, cover: c.id })} />
              {c.label}
            </label>
          ))}
        </div>
      </fieldset>
      <fieldset className="field" disabled={disabled}>
        <legend>Trials</legend>
        <div className="segmented">
          {TRIAL_COUNTS.map((n) => (
            <label key={n} className={value.trials === n ? 'active' : undefined}>
              <input type="radio" name="trials" checked={value.trials === n} onChange={() => onChange({ ...value, trials: n })} />
              {n}
            </label>
          ))}
        </div>
      </fieldset>
      <label className="check">
        <input type="checkbox" checked={value.speedChanges} disabled={disabled} onChange={(e) => onChange({ ...value, speedChanges: e.target.checked })} />
        Speed changes: in later trials the ball speeds up or slows down a little while you can see it
      </label>
      <p className="muted small">
        The ball rolls toward the line and slides behind a cover. Press Space or J (or tap) the moment you think it crosses the line. Behind the cover it
        keeps the speed it had when it went under.
      </p>
    </div>
  );
}
