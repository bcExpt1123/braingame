import type { SettingsFormProps } from '../../core/games/types';
import { CONTENT_LABELS, CONTENT_TYPES, MAX_SIZE, MIN_SIZE, type SchulteSettings } from './settings';

export function SettingsForm({ value, onChange, disabled }: SettingsFormProps<SchulteSettings>) {
  const sizes = Array.from({ length: MAX_SIZE - MIN_SIZE + 1 }, (_, i) => MIN_SIZE + i);
  return (
    <div className="form-grid">
      <label className="field">
        <span>Board size</span>
        <select value={value.size} disabled={disabled} onChange={(e) => onChange({ ...value, size: Number(e.target.value) })}>
          {sizes.map((n) => (
            <option key={n} value={n}>
              {n}×{n} — {n * n} cells{n === 5 ? ' (classic)' : ''}
            </option>
          ))}
        </select>
      </label>
      <fieldset className="field" disabled={disabled}>
        <legend>Content</legend>
        <div className="segmented">
          {CONTENT_TYPES.map((t) => (
            <label key={t} className={value.content === t ? 'active' : undefined}>
              <input type="radio" name="content" checked={value.content === t} onChange={() => onChange({ ...value, content: t })} />
              {CONTENT_LABELS[t]}
            </label>
          ))}
        </div>
      </fieldset>
      <fieldset className="field" disabled={disabled}>
        <legend>Options</legend>
        <label className="check">
          <input type="checkbox" checked={value.shuffle} onChange={(e) => onChange({ ...value, shuffle: e.target.checked })} />
          Shuffle the grid after every correct tap
        </label>
        <label className="check">
          <input type="checkbox" checked={value.markFound} onChange={(e) => onChange({ ...value, markFound: e.target.checked })} />
          Dim cells already found
        </label>
      </fieldset>
      <p className="muted small">Keep your eyes on the centre of the grid and use your peripheral vision to find each value.</p>
    </div>
  );
}
