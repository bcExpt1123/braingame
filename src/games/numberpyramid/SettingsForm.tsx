import type { SettingsFormProps } from '../../core/games/types';
import { CONTENTS, PYRAMID_COUNTS, ROW_COUNTS, ROW_TIMES, type NumberPyramidSettings } from './settings';

export function SettingsForm({ value, onChange, disabled }: SettingsFormProps<NumberPyramidSettings>) {
  return (
    <div className="form-grid">
      <fieldset className="field" disabled={disabled}>
        <legend>Content</legend>
        <div className="segmented">
          {CONTENTS.map((c) => (
            <label key={c.id} className={value.content === c.id ? 'active' : undefined}>
              <input type="radio" name="content" checked={value.content === c.id} onChange={() => onChange({ ...value, content: c.id })} />
              {c.label}
            </label>
          ))}
        </div>
      </fieldset>
      <fieldset className="field" disabled={disabled}>
        <legend>Rows</legend>
        <div className="segmented">
          {ROW_COUNTS.map((n) => (
            <label key={n} className={value.rows === n ? 'active' : undefined}>
              <input type="radio" name="rows" checked={value.rows === n} onChange={() => onChange({ ...value, rows: n })} />
              {n}
            </label>
          ))}
        </div>
      </fieldset>
      <fieldset className="field" disabled={disabled}>
        <legend>Time per row</legend>
        <div className="segmented">
          {ROW_TIMES.map((n) => (
            <label key={n} className={value.rowMs === n ? 'active' : undefined}>
              <input type="radio" name="rowMs" checked={value.rowMs === n} onChange={() => onChange({ ...value, rowMs: n })} />
              {n} ms
            </label>
          ))}
        </div>
      </fieldset>
      <fieldset className="field" disabled={disabled}>
        <legend>Pyramids per game</legend>
        <div className="segmented">
          {PYRAMID_COUNTS.map((n) => (
            <label key={n} className={value.pyramids === n ? 'active' : undefined}>
              <input type="radio" name="pyramids" checked={value.pyramids === n} onChange={() => onChange({ ...value, pyramids: n })} />
              {n}
            </label>
          ))}
        </div>
      </fieldset>
      <p className="muted small">
        Each row is wider than the one above, and the widest one fits your screen. Only the current row shows, once. Type its left and right ends (the cursor moves on by itself) and press Enter.
      </p>
    </div>
  );
}
