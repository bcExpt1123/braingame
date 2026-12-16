import type { SettingsFormProps } from '../../core/games/types';
import { studyMs } from './engine';
import { GRID_SIZES, ITEM_COUNTS, ROTATIONS, ROUND_COUNTS, type TurnedMapSettings } from './settings';

export function SettingsForm({ value, onChange, disabled }: SettingsFormProps<TurnedMapSettings>) {
  return (
    <div className="form-grid">
      <fieldset className="field" disabled={disabled}>
        <legend>Items</legend>
        <div className="segmented">
          {ITEM_COUNTS.map((n) => (
            <label key={n} className={value.items === n ? 'active' : undefined}>
              <input type="radio" name="items" checked={value.items === n} onChange={() => onChange({ ...value, items: n })} />
              {n}
            </label>
          ))}
        </div>
      </fieldset>
      <fieldset className="field" disabled={disabled}>
        <legend>Grid size</legend>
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
        <legend>Rotation</legend>
        <div className="segmented">
          {ROTATIONS.map((m) => (
            <label key={m.id} className={value.rotation === m.id ? 'active' : undefined} title={m.hint}>
              <input type="radio" name="rotation" checked={value.rotation === m.id} onChange={() => onChange({ ...value, rotation: m.id })} />
              {m.label}
            </label>
          ))}
        </div>
      </fieldset>
      <fieldset className="field" disabled={disabled}>
        <legend>Rounds</legend>
        <div className="segmented">
          {ROUND_COUNTS.map((n) => (
            <label key={n} className={value.rounds === n ? 'active' : undefined}>
              <input type="radio" name="rounds" checked={value.rounds === n} onChange={() => onChange({ ...value, rounds: n })} />
              {n}
            </label>
          ))}
        </div>
      </fieldset>
      <p className="muted small">
        {ROTATIONS.find((m) => m.id === value.rotation)?.hint}. You get {(studyMs(value.items) / 1000).toFixed(1)} s to learn where the {value.items} items sit,
        then put each one back on the turned map.
      </p>
    </div>
  );
}
