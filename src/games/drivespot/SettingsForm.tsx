import type { SettingsFormProps } from '../../core/games/types';
import { prefersReducedMotion } from './motion';
import { FREQUENCIES, LENGTHS_SEC, SPEEDS, type DriveSpotSettings } from './settings';

export function SettingsForm({ value, onChange, disabled }: SettingsFormProps<DriveSpotSettings>) {
  return (
    <div className="form-grid">
      <fieldset className="field" disabled={disabled}>
        <legend>Speed</legend>
        <div className="segmented">
          {SPEEDS.map((s) => (
            <label key={s.id} className={value.speed === s.id ? 'active' : undefined}>
              <input type="radio" name="speed" checked={value.speed === s.id} onChange={() => onChange({ ...value, speed: s.id })} />
              {s.label}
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
        <legend>Signs</legend>
        <div className="segmented">
          {FREQUENCIES.map((f) => (
            <label key={f.id} className={value.frequency === f.id ? 'active' : undefined} title={`A sign every ${f.minSec}–${f.maxSec} s`}>
              <input type="radio" name="frequency" checked={value.frequency === f.id} onChange={() => onChange({ ...value, frequency: f.id })} />
              {f.label}
            </label>
          ))}
        </div>
      </fieldset>
      <p className="muted small">
        Steer with ← → (or A / D, or the buttons under the road) and keep the car on the road. Tap every sign that matches the target before it goes
        by (or press Space for the nearest sign). Leave the others alone.
      </p>
      {prefersReducedMotion() && (
        <p className="ds-warning small" role="note">
          Your device asks for reduced motion. The road will move slowly, without moving stripes, and the speed bonus is off.
        </p>
      )}
    </div>
  );
}
