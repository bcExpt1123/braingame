import type { SettingsFormProps } from '../../core/games/types';
import { prefersReducedMotion } from './motion';
import { CONTROLS, DURATIONS, RING_SIZES, SPEEDS, type SteadyTraceSettings } from './settings';

export function SettingsForm({ value, onChange, disabled }: SettingsFormProps<SteadyTraceSettings>) {
  return (
    <div className="form-grid">
      <fieldset className="field" disabled={disabled}>
        <legend>Ring size</legend>
        <div className="segmented">
          {RING_SIZES.map((s) => (
            <label key={s.id} className={value.size === s.id ? 'active' : undefined}>
              <input type="radio" name="size" checked={value.size === s.id} onChange={() => onChange({ ...value, size: s.id })} />
              {s.label}
            </label>
          ))}
        </div>
      </fieldset>
      <fieldset className="field" disabled={disabled}>
        <legend>Speed</legend>
        <div className="segmented">
          {SPEEDS.map((s) => (
            <label key={s.id} className={value.speed === s.id ? 'active' : undefined}>
              <input type="radio" name="speed" checked={value.speed === s.id} onChange={() => onChange({ ...value, speed: s.id })} />
              {s.label}
            </label>
          ))}
        </div>
      </fieldset>
      <fieldset className="field" disabled={disabled}>
        <legend>Round</legend>
        <div className="segmented">
          {DURATIONS.map((d) => (
            <label key={d} className={value.durationSec === d ? 'active' : undefined}>
              <input type="radio" name="durationSec" checked={value.durationSec === d} onChange={() => onChange({ ...value, durationSec: d })} />
              {d} s
            </label>
          ))}
        </div>
      </fieldset>
      <fieldset className="field" disabled={disabled}>
        <legend>Control</legend>
        <div className="segmented">
          {CONTROLS.map((c) => (
            <label key={c.id} className={value.control === c.id ? 'active' : undefined} title={c.hint}>
              <input type="radio" name="control" checked={value.control === c.id} onChange={() => onChange({ ...value, control: c.id })} />
              {c.label}
            </label>
          ))}
        </div>
      </fieldset>
      <p className="muted small">
        {value.control === 'keys'
          ? 'Steer the dot with the arrow keys and keep it inside the ring.'
          : 'Keep your mouse pointer, pen or finger inside the ring as it wanders.'}{' '}
        Every 10 s the ring speeds up, shrinks a little and turns less predictably.
      </p>
      {prefersReducedMotion() && (
        <p className="st-warning small" role="note">
          Your device asks for reduced motion. This game is all about following a moving ring, so its speed will be capped.
        </p>
      )}
    </div>
  );
}
