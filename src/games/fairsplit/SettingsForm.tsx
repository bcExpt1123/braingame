import type { SettingsFormProps } from '../../core/games/types';
import { CLOSENESS, DOT_RANGES, ITEM_TIMES, ROUNDS, type FairSplitSettings } from './settings';

export function SettingsForm({ value, onChange, disabled }: SettingsFormProps<FairSplitSettings>) {
  return (
    <div className="form-grid">
      <fieldset className="field" disabled={disabled}>
        <legend>Dots</legend>
        <div className="segmented">
          {DOT_RANGES.map((d) => (
            <label key={d.id} className={value.dots === d.id ? 'active' : undefined} title={d.hint}>
              <input type="radio" name="dots" checked={value.dots === d.id} onChange={() => onChange({ ...value, dots: d.id })} />
              {d.label} ({d.min}–{d.max})
            </label>
          ))}
        </div>
      </fieldset>
      <fieldset className="field" disabled={disabled}>
        <legend>How close the split is</legend>
        <div className="segmented">
          {CLOSENESS.map((c) => (
            <label key={c.id} className={value.closeness === c.id ? 'active' : undefined} title={c.hint}>
              <input type="radio" name="closeness" checked={value.closeness === c.id} onChange={() => onChange({ ...value, closeness: c.id })} />
              {c.label}
            </label>
          ))}
        </div>
      </fieldset>
      <div className="field-row">
        <label className="field">
          <span>Boards</span>
          <select value={value.rounds} disabled={disabled} onChange={(e) => onChange({ ...value, rounds: Number(e.target.value) })}>
            {ROUNDS.map((r) => (
              <option key={r} value={r}>
                {r}
              </option>
            ))}
          </select>
        </label>
        <label className="field">
          <span>Time per board</span>
          <select value={value.itemSec} disabled={disabled} onChange={(e) => onChange({ ...value, itemSec: Number(e.target.value) })}>
            {ITEM_TIMES.map((t) => (
              <option key={t} value={t}>
                {t} seconds
              </option>
            ))}
          </select>
        </label>
      </div>
      <p className="muted small">{CLOSENESS.find((c) => c.id === value.closeness)?.hint}; about 1 board in 5 is even. Keys: ← left, → right, ↓ or = even.</p>
    </div>
  );
}
