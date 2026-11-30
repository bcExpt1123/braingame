import type { SettingsFormProps } from '../../core/games/types';
import { MAX_DIM, MIN_DIM, PRESET_IDS, PRESETS, maxMines, type MinesweeperSettings, type PresetId } from './settings';

export function SettingsForm({ value, onChange, disabled }: SettingsFormProps<MinesweeperSettings>) {
  const custom = value.preset === 'custom';
  const num = (key: 'rows' | 'cols' | 'mines', v: string) => onChange({ ...value, [key]: Number(v) });
  return (
    <div className="form-grid">
      <fieldset className="field" disabled={disabled}>
        <legend>Difficulty</legend>
        <div className="segmented">
          {PRESET_IDS.map((id: PresetId) => (
            <label key={id} className={value.preset === id ? 'active' : undefined}>
              <input
                type="radio"
                name="preset"
                checked={value.preset === id}
                onChange={() => onChange({ ...value, preset: id })}
              />
              {id === 'custom' ? 'Custom' : `${PRESETS[id].label} (${PRESETS[id].rows}×${PRESETS[id].cols}, ${PRESETS[id].mines})`}
            </label>
          ))}
        </div>
      </fieldset>
      {custom && (
        <div className="field-row">
          <label className="field">
            <span>Rows</span>
            <input type="number" min={MIN_DIM} max={MAX_DIM} value={value.rows} disabled={disabled} onChange={(e) => num('rows', e.target.value)} />
          </label>
          <label className="field">
            <span>Columns</span>
            <input type="number" min={MIN_DIM} max={MAX_DIM} value={value.cols} disabled={disabled} onChange={(e) => num('cols', e.target.value)} />
          </label>
          <label className="field">
            <span>Mines (max {maxMines(value.rows, value.cols)})</span>
            <input type="number" min={1} max={maxMines(value.rows, value.cols)} value={value.mines} disabled={disabled} onChange={(e) => num('mines', e.target.value)} />
          </label>
        </div>
      )}
      <p className="muted small">Left click reveals. Right click or long-press places a flag. Clicking a number whose flags are all placed opens its neighbours.</p>
    </div>
  );
}
