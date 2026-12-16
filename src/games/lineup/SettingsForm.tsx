import type { SettingsFormProps } from '../../core/games/types';
import { DISPLAY_TIMES, displayLabel, TRIAL_COUNTS, type LineUpSettings } from './settings';

export function SettingsForm({ value, onChange, disabled }: SettingsFormProps<LineUpSettings>) {
  return (
    <div className="form-grid">
      <fieldset className="field" disabled={disabled}>
        <legend>Display time</legend>
        <div className="segmented">
          {DISPLAY_TIMES.map((d) => (
            <label key={d} className={value.displayMs === d ? 'active' : undefined}>
              <input type="radio" name="displayMs" checked={value.displayMs === d} onChange={() => onChange({ ...value, displayMs: d })} />
              {displayLabel(d)}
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
        Is the lower line shifted left or right of the upper one? {value.displayMs ? `The lines show for ${value.displayMs} ms.` : 'The lines stay up until you answer.'}{' '}
        Results depend on your screen, so compare only with your own past runs on it.
      </p>
    </div>
  );
}
