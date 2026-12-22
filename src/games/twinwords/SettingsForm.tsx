import type { SettingsFormProps } from '../../core/games/types';
import { CONTENT_LABELS, CONTENTS, DURATIONS, LENGTHS, type TwinWordsSettings } from './settings';

export function SettingsForm({ value, onChange, disabled }: SettingsFormProps<TwinWordsSettings>) {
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
        <legend>Content</legend>
        <div className="segmented">
          {CONTENTS.map((c) => (
            <label key={c} className={value.content === c ? 'active' : undefined}>
              <input type="radio" name="content" checked={value.content === c} onChange={() => onChange({ ...value, content: c })} />
              {CONTENT_LABELS[c]}
            </label>
          ))}
        </div>
      </fieldset>
      <fieldset className="field" disabled={disabled}>
        <legend>Letters or digits</legend>
        <div className="segmented">
          {LENGTHS.map((n) => (
            <label key={n} className={value.length === n ? 'active' : undefined}>
              <input type="radio" name="length" checked={value.length === n} onChange={() => onChange({ ...value, length: n })} />
              {n}
            </label>
          ))}
        </div>
      </fieldset>
      <p className="muted small">
        Are the two items in the marked row exactly the <strong>same</strong>? Work down the page as fast as you can: ← or Different, → or Same.
        Some matching rows are misspelled on both sides, so compare the two; don’t just look for typos.
      </p>
    </div>
  );
}
