import type { SettingsFormProps } from '../../core/games/types';
import { BALL_COUNTS, JUGGLE_TIMES, ORDERS, ROUNDS, type JuggleSettings } from './settings';

export function SettingsForm({ value, onChange, disabled }: SettingsFormProps<JuggleSettings>) {
  return (
    <div className="form-grid">
      <fieldset className="field" disabled={disabled}>
        <legend>Balls</legend>
        <div className="segmented">
          {BALL_COUNTS.map((n) => (
            <label key={n} className={value.balls === n ? 'active' : undefined}>
              <input type="radio" name="balls" checked={value.balls === n} onChange={() => onChange({ ...value, balls: n })} />
              {n}
            </label>
          ))}
        </div>
      </fieldset>
      <fieldset className="field" disabled={disabled}>
        <legend>Juggle time</legend>
        <div className="segmented">
          {JUGGLE_TIMES.map((n) => (
            <label key={n} className={value.juggleSec === n ? 'active' : undefined}>
              <input type="radio" name="juggleSec" checked={value.juggleSec === n} onChange={() => onChange({ ...value, juggleSec: n })} />
              {n} s
            </label>
          ))}
        </div>
      </fieldset>
      <fieldset className="field" disabled={disabled}>
        <legend>Recall order</legend>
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
        {ROUNDS} rounds. Remember the numbers on the balls, left to right, while they are juggled about. When they land, type them {value.order === 'reverse' ? 'backwards (right to left)' : 'in the order they were shown'} with the number keys or the keypad.
      </p>
    </div>
  );
}
