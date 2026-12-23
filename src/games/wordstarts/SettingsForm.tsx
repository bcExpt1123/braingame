import type { SettingsFormProps } from '../../core/games/types';
import { DURATIONS, effectiveMin, MIN_LENGTHS, PREFIX_LENGTHS, type WordStartsSettings } from './settings';

export function SettingsForm({ value, onChange, disabled }: SettingsFormProps<WordStartsSettings>) {
  return (
    <div className="form-grid">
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
        <legend>Starting letters</legend>
        <div className="segmented">
          {PREFIX_LENGTHS.map((p) => (
            <label key={p} className={value.prefixLength === p ? 'active' : undefined}>
              <input type="radio" name="ws-prefix" checked={value.prefixLength === p} onChange={() => onChange({ ...value, prefixLength: p })} />
              {p} ({p === 2 ? 'e.g. CO' : 'e.g. PRE'})
            </label>
          ))}
        </div>
      </fieldset>
      <fieldset className="field" disabled={disabled}>
        <legend>Shortest word</legend>
        <div className="segmented">
          {MIN_LENGTHS.map((m) => (
            <label key={m} className={value.minLength === m ? 'active' : undefined}>
              <input type="radio" name="ws-min" checked={value.minLength === m} onChange={() => onChange({ ...value, minLength: m })} />
              {m} letters
            </label>
          ))}
        </div>
        {effectiveMin(value) !== value.minLength && <small className="muted">Words must be longer than the start: {effectiveMin(value)}+ letters.</small>}
      </fieldset>
      <p className="muted small">Type as many real words as you can that begin with the letters shown. Longer words score more; repeats score nothing.</p>
    </div>
  );
}
