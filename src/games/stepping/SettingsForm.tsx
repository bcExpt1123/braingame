import type { SettingsFormProps } from '../../core/games/types';
import { MAX_START, MIN_START, ORDERS, PATH_COUNTS, SPEEDS, STONE_COUNTS, type SteppingSettings } from './settings';

const range = (a: number, b: number) => Array.from({ length: b - a + 1 }, (_, i) => a + i);

export function SettingsForm({ value, onChange, disabled }: SettingsFormProps<SteppingSettings>) {
  return (
    <div className="form-grid">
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
        <legend>Stones</legend>
        <div className="segmented">
          {STONE_COUNTS.map((n) => (
            <label key={n} className={value.stones === n ? 'active' : undefined}>
              <input type="radio" name="stones" checked={value.stones === n} onChange={() => onChange({ ...value, stones: n })} />
              {n}
            </label>
          ))}
        </div>
      </fieldset>
      <fieldset className="field" disabled={disabled}>
        <legend>Paths</legend>
        <div className="segmented">
          {PATH_COUNTS.map((n) => (
            <label key={n} className={value.paths === n ? 'active' : undefined}>
              <input type="radio" name="paths" checked={value.paths === n} onChange={() => onChange({ ...value, paths: n })} />
              {n}
            </label>
          ))}
        </div>
      </fieldset>
      <fieldset className="field" disabled={disabled}>
        <legend>Hop speed</legend>
        <div className="segmented">
          {SPEEDS.map((s) => (
            <label key={s.id} className={value.speed === s.id ? 'active' : undefined} title={`${s.stepMs / 1000} s per hop`}>
              <input type="radio" name="speed" checked={value.speed === s.id} onChange={() => onChange({ ...value, speed: s.id })} />
              {s.label}
            </label>
          ))}
        </div>
      </fieldset>
      <fieldset className="field" disabled={disabled}>
        <legend>Retrace</legend>
        <div className="segmented">
          {ORDERS.map((o) => (
            <label key={o.id} className={value.order === o.id ? 'active' : undefined} title={o.hint}>
              <input type="radio" name="order" checked={value.order === o.id} onChange={() => onChange({ ...value, order: o.id })} />
              {o.label}
            </label>
          ))}
        </div>
      </fieldset>
      <p className="muted small">
        Watch the hopper jump across the stones, then tap them {value.order === 'reverse' ? 'from its last landing back to the first' : 'in the same order'}. The
        stones move before every path. A retraced path makes the next one a hop longer; a wrong tap makes it a hop shorter.
      </p>
    </div>
  );
}
