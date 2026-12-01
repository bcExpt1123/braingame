import type { SettingsFormProps } from '../../core/games/types';
import { GRID_SIZES, KINDS, ROUND_COUNTS, type OddOneSettings } from './settings';

export function SettingsForm({ value, onChange, disabled }: SettingsFormProps<OddOneSettings>) {
  return (
    <div className="form-grid">
      <label className="field">
        <span>Rounds</span>
        <select value={value.rounds} disabled={disabled} onChange={(e) => onChange({ ...value, rounds: Number(e.target.value) })}>
          {ROUND_COUNTS.map((n) => (
            <option key={n} value={n}>
              {n} rounds
            </option>
          ))}
        </select>
      </label>
      <fieldset className="field" disabled={disabled}>
        <legend>Grid</legend>
        <div className="segmented">
          {GRID_SIZES.map((g) => (
            <label key={g} className={value.grid === g ? 'active' : undefined}>
              <input type="radio" name="grid" checked={value.grid === g} onChange={() => onChange({ ...value, grid: g })} />
              {g}×{g}
            </label>
          ))}
        </div>
      </fieldset>
      <fieldset className="field" disabled={disabled}>
        <legend>What differs</legend>
        <div className="segmented">
          {KINDS.map((k) => (
            <label key={k.id} className={value.kind === k.id ? 'active' : undefined} title={k.hint}>
              <input type="radio" name="kind" checked={value.kind === k.id} onChange={() => onChange({ ...value, kind: k.id })} />
              {k.label}
            </label>
          ))}
        </div>
      </fieldset>
      <p className="muted small">One tile in the grid is slightly different. Tap it. The difference gets smaller every round.</p>
    </div>
  );
}
