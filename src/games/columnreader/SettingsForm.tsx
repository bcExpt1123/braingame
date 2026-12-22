import type { SettingsFormProps } from '../../core/games/types';
import { wpmFor } from './engine';
import { LENGTHS, PACES, START_WIDTHS, paceOf, type ColumnReaderSettings } from './settings';

export function SettingsForm({ value, onChange, disabled }: SettingsFormProps<ColumnReaderSettings>) {
  const pace = paceOf(value.pace);
  return (
    <div className="form-grid">
      <fieldset className="field" disabled={disabled}>
        <legend>Starting width (words per line)</legend>
        <div className="segmented">
          {START_WIDTHS.map((n) => (
            <label key={n} className={value.startWidth === n ? 'active' : undefined}>
              <input type="radio" name="startWidth" checked={value.startWidth === n} onChange={() => onChange({ ...value, startWidth: n })} />
              {n}
            </label>
          ))}
        </div>
      </fieldset>
      <fieldset className="field" disabled={disabled}>
        <legend>Pace</legend>
        <div className="segmented">
          {PACES.map((p) => (
            <label key={p.id} className={value.pace === p.id ? 'active' : undefined}>
              <input type="radio" name="pace" checked={value.pace === p.id} onChange={() => onChange({ ...value, pace: p.id })} />
              {p.label} ({(p.lineMs / 1000).toFixed(1)} s)
            </label>
          ))}
        </div>
      </fieldset>
      <fieldset className="field" disabled={disabled}>
        <legend>Passage length</legend>
        <div className="segmented">
          {LENGTHS.map((l) => (
            <label key={l.id} className={value.length === l.id ? 'active' : undefined}>
              <input type="radio" name="length" checked={value.length === l.id} onChange={() => onChange({ ...value, length: l.id })} />
              {l.label} (~{l.words})
            </label>
          ))}
        </div>
      </fieldset>
      <fieldset className="field" disabled={disabled}>
        <legend>Options</legend>
        <label className="check">
          <input type="checkbox" checked={value.adaptive} onChange={(e) => onChange({ ...value, adaptive: e.target.checked })} />
          Adaptive width (one word wider after a perfect passage, narrower after two or more wrong)
        </label>
      </fieldset>
      <p className="muted small">
        {value.startWidth} words a line at {(pace.lineMs / 1000).toFixed(1)} s a line is about {wpmFor(value.startWidth, pace.lineMs)} words per minute. Lines break between phrases where they can. Three
        passages, three questions each; the passages are shared with Word Stream, and the long ones are also harder.
      </p>
    </div>
  );
}
