import type { SettingsFormProps } from '../../core/games/types';
import { GRID_SIZES, MAX_LIVES, MAX_START, MIN_LIVES, MIN_START, MODES, ORDERS, SPEEDS, type SequenceSettings } from './settings';

const range = (a: number, b: number) => Array.from({ length: b - a + 1 }, (_, i) => a + i);

export function SettingsForm({ value, onChange, disabled }: SettingsFormProps<SequenceSettings>) {
  return (
    <div className="form-grid">
      <fieldset className="field" disabled={disabled}>
        <legend>Items</legend>
        <div className="segmented">
          {MODES.map((m) => (
            <label key={m.id} className={value.mode === m.id ? 'active' : undefined} title={m.hint}>
              <input type="radio" name="mode" checked={value.mode === m.id} onChange={() => onChange({ ...value, mode: m.id })} />
              {m.label}
            </label>
          ))}
        </div>
      </fieldset>
      {value.mode === 'squares' && (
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
      )}
      <fieldset className="field" disabled={disabled}>
        <legend>Repeat</legend>
        <div className="segmented">
          {ORDERS.map((o) => (
            <label key={o.id} className={value.order === o.id ? 'active' : undefined} title={o.hint}>
              <input type="radio" name="order" checked={value.order === o.id} onChange={() => onChange({ ...value, order: o.id })} />
              {o.label}
            </label>
          ))}
        </div>
      </fieldset>
      <fieldset className="field" disabled={disabled}>
        <legend>Start length</legend>
        <div className="segmented">
          {range(MIN_START, MAX_START).map((n) => (
            <label key={n} className={value.startLength === n ? 'active' : undefined}>
              <input type="radio" name="startLength" checked={value.startLength === n} onChange={() => onChange({ ...value, startLength: n })} />
              {n}
            </label>
          ))}
        </div>
      </fieldset>
      <fieldset className="field" disabled={disabled}>
        <legend>Lives</legend>
        <div className="segmented">
          {range(MIN_LIVES, MAX_LIVES).map((n) => (
            <label key={n} className={value.lives === n ? 'active' : undefined}>
              <input type="radio" name="lives" checked={value.lives === n} onChange={() => onChange({ ...value, lives: n })} />
              {'♥'.repeat(n)}
            </label>
          ))}
        </div>
      </fieldset>
      <fieldset className="field" disabled={disabled}>
        <legend>Speed</legend>
        <div className="segmented">
          {SPEEDS.map((s) => (
            <label key={s.id} className={value.speed === s.id ? 'active' : undefined} title={`${s.stepMs / 1000} s per item`}>
              <input type="radio" name="speed" checked={value.speed === s.id} onChange={() => onChange({ ...value, speed: s.id })} />
              {s.label}
            </label>
          ))}
        </div>
      </fieldset>
      <p className="muted small">
        Watch the sequence, then {value.mode === 'squares' ? 'tap the squares' : 'type the digits (keypad or keyboard)'}{' '}
        {value.order === 'backward' ? 'from last to first' : 'in the same order'}. Each success adds one item.
      </p>
    </div>
  );
}
