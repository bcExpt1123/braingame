import type { SettingsFormProps } from '../../core/games/types';
import { BLANKS, LIMITS, ROUND_COUNTS, SIZES, type TowerWatchSettings } from './settings';

export function SettingsForm({ value, onChange, disabled }: SettingsFormProps<TowerWatchSettings>) {
  return (
    <div className="form-grid">
      <fieldset className="field" disabled={disabled}>
        <legend>Windows</legend>
        <div className="segmented">
          {SIZES.map((s) => (
            <label key={s.id} className={value.windows === s.id ? 'active' : undefined} title={`${s.cols} × ${s.rows}`}>
              <input type="radio" name="windows" checked={value.windows === s.id} onChange={() => onChange({ ...value, windows: s.id })} />
              {s.id}
            </label>
          ))}
        </div>
      </fieldset>
      <fieldset className="field" disabled={disabled}>
        <legend>Blank between views</legend>
        <div className="segmented">
          {BLANKS.map((b) => (
            <label key={b} className={value.blankMs === b ? 'active' : undefined}>
              <input type="radio" name="blankMs" checked={value.blankMs === b} onChange={() => onChange({ ...value, blankMs: b })} />
              {b} ms
            </label>
          ))}
        </div>
      </fieldset>
      <div className="field-row">
        <label className="field">
          <span>Rounds</span>
          <select value={value.rounds} disabled={disabled} onChange={(e) => onChange({ ...value, rounds: Number(e.target.value) })}>
            {ROUND_COUNTS.map((r) => (
              <option key={r} value={r}>
                {r}
              </option>
            ))}
          </select>
        </label>
        <label className="field">
          <span>Time to find it</span>
          <select value={value.limitSec} disabled={disabled} onChange={(e) => onChange({ ...value, limitSec: Number(e.target.value) })}>
            {LIMITS.map((t) => (
              <option key={t} value={t}>
                {t} seconds
              </option>
            ))}
          </select>
        </label>
      </div>
      <p className="muted small">Look at the tower; it blanks out and comes back with one window changed. Tap that window. Arrow keys move between windows, Enter or Space taps.</p>
    </div>
  );
}
