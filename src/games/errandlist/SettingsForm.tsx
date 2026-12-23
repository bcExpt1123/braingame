import type { SettingsFormProps } from '../../core/games/types';
import { fitShelf, LENGTHS, SHELF_SIZES, type ErrandListSettings } from './settings';

export function SettingsForm({ value, onChange, disabled }: SettingsFormProps<ErrandListSettings>) {
  return (
    <div className="form-grid">
      <fieldset className="field" disabled={disabled}>
        <legend>Errands per list</legend>
        <div className="segmented">
          {LENGTHS.map((l) => (
            <label key={l} className={value.length === l ? 'active' : undefined}>
              <input type="radio" name="el-length" checked={value.length === l} onChange={() => onChange({ ...value, length: l, shelf: fitShelf(value.shelf, l) })} />
              {l}
            </label>
          ))}
        </div>
      </fieldset>
      <fieldset className="field" disabled={disabled}>
        <legend>Items on the shelf</legend>
        <div className="segmented">
          {SHELF_SIZES.map((n) => (
            <label key={n} className={value.shelf === n ? 'active' : undefined} title={n < value.length ? `Too few for ${value.length} errands` : undefined}>
              <input type="radio" name="el-shelf" checked={value.shelf === n} disabled={n < value.length} onChange={() => onChange({ ...value, shelf: n })} />
              {n}
            </label>
          ))}
        </div>
      </fieldset>
      <fieldset className="field" disabled={disabled}>
        <legend>Instructions</legend>
        <div className="segmented">
          <label className={value.mode === 'voice' ? 'active' : undefined}>
            <input type="radio" name="el-mode" checked={value.mode === 'voice'} onChange={() => onChange({ ...value, mode: 'voice' })} />
            Spoken
          </label>
          <label className={value.mode === 'text' ? 'active' : undefined}>
            <input type="radio" name="el-mode" checked={value.mode === 'text'} onChange={() => onChange({ ...value, mode: 'text' })} />
            Text (no sound)
          </label>
        </div>
      </fieldset>
      <p className="muted small">
        Hear (or read) a list of errands like "pick up the red cup, then the blue box", then tap those items on the shelf in that order.
        Spoken lists are said once; text shows for a few seconds.
      </p>
    </div>
  );
}
