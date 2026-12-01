import type { SettingsFormProps } from '../../core/games/types';
import { ANGLE_MODES, MAX_CELLS, MIN_CELLS, TRIAL_COUNTS, type RotationSettings } from './settings';

export function SettingsForm({ value, onChange, disabled }: SettingsFormProps<RotationSettings>) {
  const cellCounts = Array.from({ length: MAX_CELLS - MIN_CELLS + 1 }, (_, i) => MIN_CELLS + i);
  return (
    <div className="form-grid">
      <label className="field">
        <span>Trials</span>
        <select value={value.trials} disabled={disabled} onChange={(e) => onChange({ ...value, trials: Number(e.target.value) })}>
          {TRIAL_COUNTS.map((n) => (
            <option key={n} value={n}>
              {n} trials{n === 20 ? ' (classic)' : ''}
            </option>
          ))}
        </select>
      </label>
      <fieldset className="field" disabled={disabled}>
        <legend>Squares per shape</legend>
        <div className="segmented">
          {cellCounts.map((n) => (
            <label key={n} className={value.cells === n ? 'active' : undefined}>
              <input type="radio" name="cells" checked={value.cells === n} onChange={() => onChange({ ...value, cells: n })} />
              {n}
            </label>
          ))}
        </div>
      </fieldset>
      <fieldset className="field" disabled={disabled}>
        <legend>Turns</legend>
        <div className="segmented">
          {ANGLE_MODES.map((m) => (
            <label key={m.id} className={value.angles === m.id ? 'active' : undefined} title={m.hint}>
              <input type="radio" name="angles" checked={value.angles === m.id} onChange={() => onChange({ ...value, angles: m.id })} />
              {m.label}
            </label>
          ))}
        </div>
      </fieldset>
      <p className="muted small">
        Half the pairs are a turned copy, half a mirror image. Answer Same with ← or 1 and Mirror with → or 2.
      </p>
    </div>
  );
}
