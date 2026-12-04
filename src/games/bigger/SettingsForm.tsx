import type { SettingsFormProps } from '../../core/games/types';
import { DURATIONS, OP_SETS, RANGES, type BiggerSettings } from './settings';

export function SettingsForm({ value, onChange, disabled }: SettingsFormProps<BiggerSettings>) {
  return (
    <div className="form-grid">
      <fieldset className="field" disabled={disabled}>
        <legend>Operations</legend>
        <div className="segmented">
          {OP_SETS.map((o) => (
            <label key={o.id} className={value.ops === o.id ? 'active' : undefined} title={o.name}>
              <input type="radio" name="ops" checked={value.ops === o.id} onChange={() => onChange({ ...value, ops: o.id })} />
              {o.label}
            </label>
          ))}
        </div>
      </fieldset>
      <fieldset className="field" disabled={disabled}>
        <legend>Numbers</legend>
        <div className="segmented">
          {RANGES.map((r) => (
            <label key={r.id} className={value.range === r.id ? 'active' : undefined} title={r.hint}>
              <input type="radio" name="range" checked={value.range === r.id} onChange={() => onChange({ ...value, range: r.id })} />
              {r.label}
            </label>
          ))}
        </div>
      </fieldset>
      <label className="field">
        <span>Time</span>
        <select value={value.durationSec} disabled={disabled} onChange={(e) => onChange({ ...value, durationSec: Number(e.target.value) })}>
          {DURATIONS.map((d) => (
            <option key={d} value={d}>
              {d} seconds
            </option>
          ))}
        </select>
      </label>
      <fieldset className="field" disabled={disabled}>
        <legend>Equal answer</legend>
        <div className="segmented">
          {[true, false].map((on) => (
            <label key={String(on)} className={value.allowEqual === on ? 'active' : undefined}>
              <input type="radio" name="allowEqual" checked={value.allowEqual === on} onChange={() => onChange({ ...value, allowEqual: on })} />
              {on ? 'On' : 'Off'}
            </label>
          ))}
        </div>
      </fieldset>
      <p className="muted small">
        Tap the <strong>bigger</strong> side{value.allowEqual ? ', or Equal when both are the same' : ''}. Keys: ← left, → right
        {value.allowEqual ? ', ↓ or = equal' : ''}.
      </p>
    </div>
  );
}
