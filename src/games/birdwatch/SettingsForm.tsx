import type { SettingsFormProps } from '../../core/games/types';
import { BIRD_COUNTS, START_FLASHES, TRIAL_COUNTS, type BirdWatchSettings } from './settings';

export function SettingsForm({ value, onChange, disabled }: SettingsFormProps<BirdWatchSettings>) {
  return (
    <div className="form-grid">
      <fieldset className="field" disabled={disabled}>
        <legend>Birds in the flock</legend>
        <div className="segmented">
          {BIRD_COUNTS.map((n) => (
            <label key={n} className={value.birds === n ? 'active' : undefined}>
              <input type="radio" name="birds" checked={value.birds === n} onChange={() => onChange({ ...value, birds: n })} />
              {n}
            </label>
          ))}
        </div>
      </fieldset>
      <fieldset className="field" disabled={disabled}>
        <legend>Starting flash</legend>
        <div className="segmented">
          {START_FLASHES.map((ms) => (
            <label key={ms} className={value.startMs === ms ? 'active' : undefined}>
              <input type="radio" name="startMs" checked={value.startMs === ms} onChange={() => onChange({ ...value, startMs: ms })} />
              {ms} ms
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
      <p className="muted small">The odd bird differs in color, the way it faces or its wings. Each right spot makes the next flash 15% shorter; a miss makes it 25% longer.</p>
    </div>
  );
}
