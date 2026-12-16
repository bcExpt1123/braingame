import type { SettingsFormProps } from '../../core/games/types';
import { GRID_SIZES, MAX_STEPS, MIN_STEPS, ROUTE_COUNTS, VOICES, type DirectionsSettings } from './settings';
import { canSpeak } from './speech';

export function SettingsForm({ value, onChange, disabled }: SettingsFormProps<DirectionsSettings>) {
  const stepCounts = Array.from({ length: MAX_STEPS - MIN_STEPS + 1 }, (_, i) => MIN_STEPS + i);
  return (
    <div className="form-grid">
      <label className="field">
        <span>Routes</span>
        <select value={value.routes} disabled={disabled} onChange={(e) => onChange({ ...value, routes: Number(e.target.value) })}>
          {ROUTE_COUNTS.map((n) => (
            <option key={n} value={n}>
              {n} routes
            </option>
          ))}
        </select>
      </label>
      <label className="field">
        <span>Steps per route</span>
        <select value={value.steps} disabled={disabled} onChange={(e) => onChange({ ...value, steps: Number(e.target.value) })}>
          {stepCounts.map((n) => (
            <option key={n} value={n}>
              {n} steps
            </option>
          ))}
        </select>
      </label>
      <fieldset className="field" disabled={disabled}>
        <legend>Map size</legend>
        <div className="segmented">
          {GRID_SIZES.map((n) => (
            <label key={n} className={value.grid === n ? 'active' : undefined}>
              <input type="radio" name="grid" checked={value.grid === n} onChange={() => onChange({ ...value, grid: n })} />
              {n}×{n} streets
            </label>
          ))}
        </div>
      </fieldset>
      <fieldset className="field" disabled={disabled}>
        <legend>Directions</legend>
        <div className="segmented">
          {VOICES.map((v) => (
            <label key={v.id} className={value.voice === v.id ? 'active' : undefined} title={v.hint}>
              <input type="radio" name="voice" checked={value.voice === v.id} onChange={() => onChange({ ...value, voice: v.id })} />
              {v.label}
            </label>
          ))}
        </div>
      </fieldset>
      <fieldset className="field" disabled={disabled}>
        <legend>Map during directions</legend>
        <div className="segmented">
          {[true, false].map((on) => (
            <label key={String(on)} className={value.showMap === on ? 'active' : undefined}>
              <input type="radio" name="showMap" checked={value.showMap === on} onChange={() => onChange({ ...value, showMap: on })} />
              {on ? 'Shown' : 'Hidden'}
            </label>
          ))}
        </div>
      </fieldset>
      {value.voice === 'spoken' && !canSpeak() && (
        <p className="small" role="note">⚠ This browser cannot read text aloud, so the directions will be written instead.</p>
      )}
      <p className="muted small">
        You start at the marked crossing, facing the arrow. Left and right are your own, so they depend on which way you face. Follow the directions in your head, then tap where you end up (or move with the arrow keys and press Enter).
      </p>
    </div>
  );
}
