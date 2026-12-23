import type { SettingsFormProps } from '../../core/games/types';
import { START_TIMES, TRIAL_COUNTS, type CenterEdgeSettings } from './settings';

export function SettingsForm({ value, onChange, disabled }: SettingsFormProps<CenterEdgeSettings>) {
  return (
    <div className="form-grid">
      <fieldset className="field" disabled={disabled}>
        <legend>Starting flash time</legend>
        <div className="segmented">
          {START_TIMES.map((ms) => (
            <label key={ms} className={value.startMs === ms ? 'active' : undefined}>
              <input type="radio" name="ce-start" checked={value.startMs === ms} onChange={() => onChange({ ...value, startMs: ms })} />
              {ms} ms
            </label>
          ))}
        </div>
      </fieldset>
      <fieldset className="field" disabled={disabled}>
        <legend>Distractors</legend>
        <div className="segmented">
          {[true, false].map((on) => (
            <label key={String(on)} className={value.distractors === on ? 'active' : undefined}>
              <input type="radio" name="ce-distractors" checked={value.distractors === on} onChange={() => onChange({ ...value, distractors: on })} />
              {on ? 'On (from 200 ms)' : 'Off'}
            </label>
          ))}
        </div>
      </fieldset>
      <fieldset className="field" disabled={disabled}>
        <legend>Trials</legend>
        <div className="segmented">
          {TRIAL_COUNTS.map((t) => (
            <label key={t} className={value.trials === t ? 'active' : undefined}>
              <input type="radio" name="ce-trials" checked={value.trials === t} onChange={() => onChange({ ...value, trials: t })} />
              {t}
            </label>
          ))}
        </div>
      </fieldset>
      <p className="muted small">
        A sedan or a hatchback flashes in the middle while a yellow sign flashes near the edge. Say which vehicle it was, then where the sign
        was. Two right in a row make the flash shorter; a mistake makes it longer.
      </p>
    </div>
  );
}
