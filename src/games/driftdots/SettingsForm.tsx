import type { SettingsFormProps } from '../../core/games/types';
import { prefersReducedMotion } from './motion';
import { DIRECTION_COUNTS, TRIAL_COUNTS, VIEW_TIMES, type DriftDotsSettings } from './settings';

export function SettingsForm({ value, onChange, disabled }: SettingsFormProps<DriftDotsSettings>) {
  return (
    <div className="form-grid">
      <fieldset className="field" disabled={disabled}>
        <legend>Directions</legend>
        <div className="segmented">
          {DIRECTION_COUNTS.map((d) => (
            <label key={d} className={value.directions === d ? 'active' : undefined} title={d === 4 ? 'Up, down, left, right' : 'Diagonals too'}>
              <input type="radio" name="directions" checked={value.directions === d} onChange={() => onChange({ ...value, directions: d })} />
              {d}
            </label>
          ))}
        </div>
      </fieldset>
      <fieldset className="field" disabled={disabled}>
        <legend>Viewing time</legend>
        <div className="segmented">
          {VIEW_TIMES.map((v) => (
            <label key={v} className={value.viewMs === v ? 'active' : undefined}>
              <input type="radio" name="viewMs" checked={value.viewMs === v} onChange={() => onChange({ ...value, viewMs: v })} />
              {v} ms
            </label>
          ))}
        </div>
      </fieldset>
      <fieldset className="field" disabled={disabled}>
        <legend>Trials</legend>
        <div className="segmented">
          {TRIAL_COUNTS.map((n) => (
            <label key={n} className={value.trials === n ? 'active' : undefined}>
              <input type="radio" name="trials" checked={value.trials === n} onChange={() => onChange({ ...value, trials: n })} />
              {n}
            </label>
          ))}
        </div>
      </fieldset>
      <p className="muted small">
        Some dots drift the same way, the rest move at random. Say which way the group went
        {value.directions === 8 ? ' (diagonals too: press two arrow keys together, or use the number pad)' : ''}. Below 20% and 10% of dots moving together
        the dots show for less time.
      </p>
      {prefersReducedMotion() && (
        <p className="dd-warning small" role="note">
          Your device asks for reduced motion. This game is all about moving dots, so they will move at half speed.
        </p>
      )}
    </div>
  );
}
