import type { SettingsFormProps } from '../../core/games/types';
import { CLOSENESS, DURATIONS, LENGTHS, LETTERS_CHANGED, type RealWordSettings } from './settings';

export function SettingsForm({ value, onChange, disabled }: SettingsFormProps<RealWordSettings>) {
  const changed = LETTERS_CHANGED[value.closeness];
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
        <legend>Letters</legend>
        <div className="segmented">
          {LENGTHS.map((l) => (
            <label key={l} className={value.length === l ? 'active' : undefined}>
              <input type="radio" name="length" checked={value.length === l} onChange={() => onChange({ ...value, length: l })} />
              {l === 'mixed' ? 'Mixed' : l}
            </label>
          ))}
        </div>
      </fieldset>
      <fieldset className="field" disabled={disabled}>
        <legend>Made-up words are</legend>
        <div className="segmented">
          {CLOSENESS.map((c) => (
            <label key={c} className={value.closeness === c ? 'active' : undefined}>
              <input type="radio" name="closeness" checked={value.closeness === c} onChange={() => onChange({ ...value, closeness: c })} />
              {c[0].toUpperCase() + c.slice(1)}
            </label>
          ))}
        </div>
        <small className="muted">
          {changed} letter{changed === 1 ? '' : 's'} away from a real word
        </small>
      </fieldset>
      <p className="muted small">
        Is each one a <strong>real word</strong>? Answer as fast as you can: ← or Made up, → or Real.
      </p>
    </div>
  );
}
