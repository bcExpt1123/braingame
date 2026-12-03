import type { SettingsFormProps } from '../../core/games/types';
import { BOARD_COUNTS, GRID_SIZES, MAX_START_TILES, MIN_START_TILES, SHOW_TIMES, type FlashGridSettings } from './settings';

const range = (a: number, b: number) => Array.from({ length: b - a + 1 }, (_, i) => a + i);

export function SettingsForm({ value, onChange, disabled }: SettingsFormProps<FlashGridSettings>) {
  return (
    <div className="form-grid">
      <label className="field">
        <span>Boards</span>
        <select value={value.boards} disabled={disabled} onChange={(e) => onChange({ ...value, boards: Number(e.target.value) })}>
          {BOARD_COUNTS.map((n) => (
            <option key={n} value={n}>
              {n} boards
            </option>
          ))}
        </select>
      </label>
      <fieldset className="field" disabled={disabled}>
        <legend>Starting tiles</legend>
        <div className="segmented">
          {range(MIN_START_TILES, MAX_START_TILES).map((n) => (
            <label key={n} className={value.startTiles === n ? 'active' : undefined}>
              <input type="radio" name="startTiles" checked={value.startTiles === n} onChange={() => onChange({ ...value, startTiles: n })} />
              {n}
            </label>
          ))}
        </div>
      </fieldset>
      <fieldset className="field" disabled={disabled}>
        <legend>Starting grid</legend>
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
        <legend>Show time</legend>
        <div className="segmented">
          {SHOW_TIMES.map((s) => (
            <label key={s.id} className={value.show === s.id ? 'active' : undefined}>
              <input type="radio" name="show" checked={value.show === s.id} onChange={() => onChange({ ...value, show: s.id })} />
              {s.label} ({s.showMs / 1000} s)
            </label>
          ))}
        </div>
      </fieldset>
      <p className="muted small">
        Some tiles light up together, then go dark. Tap the same tiles, in any order. A perfect board adds a tile (and the grid grows to fit); a
        mistake takes one away. Arrow keys move between tiles; Enter or Space taps.
      </p>
    </div>
  );
}
