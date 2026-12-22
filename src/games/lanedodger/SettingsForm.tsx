import type { SettingsFormProps } from '../../core/games/types';
import { END_SPEED_FACTOR, LANE_COUNTS, LENGTHS_SEC, START_SPEEDS, type LaneDodgerSettings } from './settings';
import { prefersReducedMotion } from './motion';

export function SettingsForm({ value, onChange, disabled }: SettingsFormProps<LaneDodgerSettings>) {
  return (
    <div className="form-grid">
      <fieldset className="field" disabled={disabled}>
        <legend>Lanes</legend>
        <div className="segmented">
          {LANE_COUNTS.map((n) => (
            <label key={n} className={value.lanes === n ? 'active' : undefined}>
              <input type="radio" name="lanes" checked={value.lanes === n} onChange={() => onChange({ ...value, lanes: n })} />
              {n}
            </label>
          ))}
        </div>
      </fieldset>
      <fieldset className="field" disabled={disabled}>
        <legend>Length</legend>
        <div className="segmented">
          {LENGTHS_SEC.map((n) => (
            <label key={n} className={value.lengthSec === n ? 'active' : undefined}>
              <input type="radio" name="lengthSec" checked={value.lengthSec === n} onChange={() => onChange({ ...value, lengthSec: n })} />
              {n} s
            </label>
          ))}
        </div>
      </fieldset>
      <fieldset className="field" disabled={disabled}>
        <legend>Starting speed</legend>
        <div className="segmented">
          {START_SPEEDS.map((s) => (
            <label key={s.id} className={value.startSpeed === s.id ? 'active' : undefined}>
              <input type="radio" name="startSpeed" checked={value.startSpeed === s.id} onChange={() => onChange({ ...value, startSpeed: s.id })} />
              {s.label}
            </label>
          ))}
        </div>
      </fieldset>
      <p className="muted small">
        Switch lanes to get past the obstacles. The track speeds up evenly to {END_SPEED_FACTOR}× the starting speed. One switch is always enough to get from
        one gap to the next.
      </p>
      {prefersReducedMotion() && (
        <p className="ld-warning small">Your system asks for reduced motion, so the track moves at a slow, steady speed whatever you pick here.</p>
      )}
    </div>
  );
}
