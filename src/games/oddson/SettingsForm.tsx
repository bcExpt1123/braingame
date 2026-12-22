import type { SettingsFormProps } from '../../core/games/types';
import { CLOSENESS, DISPLAYS, ROUNDS, type OddsOnSettings } from './settings';

export function SettingsForm({ value, onChange, disabled }: SettingsFormProps<OddsOnSettings>) {
  return (
    <div className="form-grid">
      <fieldset className="field" disabled={disabled}>
        <legend>Show</legend>
        <div className="segmented">
          {DISPLAYS.map((d) => (
            <label key={d.id} className={value.display === d.id ? 'active' : undefined} title={d.hint}>
              <input type="radio" name="display" checked={value.display === d.id} onChange={() => onChange({ ...value, display: d.id })} />
              {d.label}
            </label>
          ))}
        </div>
      </fieldset>
      <fieldset className="field" disabled={disabled}>
        <legend>How close the odds are</legend>
        <div className="segmented">
          {CLOSENESS.map((c) => (
            <label key={c.id} className={value.closeness === c.id ? 'active' : undefined} title={c.hint}>
              <input type="radio" name="closeness" checked={value.closeness === c.id} onChange={() => onChange({ ...value, closeness: c.id })} />
              {c.label}
            </label>
          ))}
        </div>
      </fieldset>
      <label className="field">
        <span>Rounds</span>
        <select value={value.rounds} disabled={disabled} onChange={(e) => onChange({ ...value, rounds: Number(e.target.value) })}>
          {ROUNDS.map((r) => (
            <option key={r} value={r}>
              {r}
            </option>
          ))}
        </select>
      </label>
      <p className="muted small">
        {DISPLAYS.find((d) => d.id === value.display)?.hint}. {CLOSENESS.find((c) => c.id === value.closeness)?.hint}. Keys: ← or 1 for A, → or 2 for B.
      </p>
    </div>
  );
}
