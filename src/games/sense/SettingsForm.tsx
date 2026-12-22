import type { SettingsFormProps } from '../../core/games/types';
import { DURATIONS, LENGTHS, WORD_RANGE, type SenseSettings } from './settings';

export function SettingsForm({ value, onChange, disabled }: SettingsFormProps<SenseSettings>) {
  const [min, max] = WORD_RANGE[value.length];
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
        <legend>Sentences</legend>
        <div className="segmented">
          {LENGTHS.map((l) => (
            <label key={l} className={value.length === l ? 'active' : undefined}>
              <input type="radio" name="length" checked={value.length === l} onChange={() => onChange({ ...value, length: l })} />
              {l[0].toUpperCase() + l.slice(1)}
            </label>
          ))}
        </div>
        <small className="muted">
          {min}–{max} words each
        </small>
      </fieldset>
      <p className="muted small">
        Does each sentence <strong>make sense</strong>? Answer as fast as you can: ← or Nonsense, → or Sense. No trick questions: go with the
        everyday meaning.
      </p>
    </div>
  );
}
