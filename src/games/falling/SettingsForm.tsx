import type { SettingsFormProps } from '../../core/games/types';
import { LIVES, OP_SETS, SPEEDS, type FallingSettings } from './settings';

export function SettingsForm({ value, onChange, disabled }: SettingsFormProps<FallingSettings>) {
  return (
    <div className="form-grid">
      <fieldset className="field" disabled={disabled}>
        <legend>Operations</legend>
        <div className="segmented">
          {OP_SETS.map((o) => (
            <label key={o.id} className={value.ops === o.id ? 'active' : undefined} title={o.name}>
              <input type="radio" name="ops" checked={value.ops === o.id} onChange={() => onChange({ ...value, ops: o.id })} />
              {o.label}
            </label>
          ))}
        </div>
      </fieldset>
      <fieldset className="field" disabled={disabled}>
        <legend>Starting speed</legend>
        <div className="segmented">
          {SPEEDS.map((s) => (
            <label key={s.id} className={value.speed === s.id ? 'active' : undefined} title={`${s.fallMs / 1000} s to fall at the start`}>
              <input type="radio" name="speed" checked={value.speed === s.id} onChange={() => onChange({ ...value, speed: s.id })} />
              {s.label}
            </label>
          ))}
        </div>
      </fieldset>
      <fieldset className="field" disabled={disabled}>
        <legend>Lives</legend>
        <div className="segmented">
          {LIVES.map((n) => (
            <label key={n} className={value.lives === n ? 'active' : undefined}>
              <input type="radio" name="lives" checked={value.lives === n} onChange={() => onChange({ ...value, lives: n })} />
              {'♥'.repeat(n)}
            </label>
          ))}
        </div>
      </fieldset>
      <p className="muted small">
        Type the answer to clear a drop before it lands; the lowest drop with that answer goes first. A right answer is taken as soon as it is typed
        (press Enter when it could still be the start of a longer one). Keypad or keyboard.
      </p>
    </div>
  );
}
