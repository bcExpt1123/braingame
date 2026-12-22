import type { SettingsFormProps } from '../../core/games/types';
import { CROSS_SEC, LENGTHS, SPEEDS, START_WALKERS, type CollisionSettings } from './settings';

export function SettingsForm({ value, onChange, disabled }: SettingsFormProps<CollisionSettings>) {
  return (
    <div className="form-grid">
      <fieldset className="field" disabled={disabled}>
        <legend>Starting walkers</legend>
        <div className="segmented">
          {START_WALKERS.map((n) => (
            <label key={n} className={value.start === n ? 'active' : undefined}>
              <input type="radio" name="cc-start" checked={value.start === n} onChange={() => onChange({ ...value, start: n })} />
              {n}
            </label>
          ))}
        </div>
      </fieldset>
      <fieldset className="field" disabled={disabled}>
        <legend>Speed</legend>
        <div className="segmented">
          {SPEEDS.map((s) => (
            <label key={s} className={value.speed === s ? 'active' : undefined}>
              <input type="radio" name="cc-speed" checked={value.speed === s} onChange={() => onChange({ ...value, speed: s })} />
              {s[0].toUpperCase() + s.slice(1)}
            </label>
          ))}
        </div>
        <small className="muted">{CROSS_SEC[value.speed]} s to cross the board</small>
      </fieldset>
      <label className="field">
        <span>Length</span>
        <select value={value.lengthSec} disabled={disabled} onChange={(e) => onChange({ ...value, lengthSec: Number(e.target.value) })}>
          {LENGTHS.map((l) => (
            <option key={l} value={l}>
              {l} seconds
            </option>
          ))}
        </select>
      </label>
      <p className="muted small">
        Walkers cross the board on paths that meet. Tap one to stop it for 1.5 s so it doesn’t bump into another. One more walker joins every 20 s (up to 4 more).
      </p>
    </div>
  );
}
