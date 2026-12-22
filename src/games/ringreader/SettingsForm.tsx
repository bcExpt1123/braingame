import type { SettingsFormProps } from '../../core/games/types';
import { ViewingSetupPanel } from '../../core/viewing/ViewingSetupPanel';
import { DIRECTION_MODES, LETTER_COUNTS, START_LEVELS, TRIAL_COUNTS, type RingReaderSettings } from './settings';

export function SettingsForm({ value, onChange, disabled }: SettingsFormProps<RingReaderSettings>) {
  return (
    <div className="form-grid">
      <fieldset className="field" disabled={disabled}>
        <legend>Letters in the ring</legend>
        <div className="segmented">
          {LETTER_COUNTS.map((n) => (
            <label key={n} className={value.letters === n ? 'active' : undefined}>
              <input type="radio" name="letters" checked={value.letters === n} onChange={() => onChange({ ...value, letters: n })} />
              {n}
            </label>
          ))}
        </div>
      </fieldset>
      <fieldset className="field" disabled={disabled}>
        <legend>Starting distance</legend>
        <div className="segmented">
          {START_LEVELS.map((s) => (
            <label key={s.level} className={value.startLevel === s.level ? 'active' : undefined}>
              <input type="radio" name="startLevel" checked={value.startLevel === s.level} onChange={() => onChange({ ...value, startLevel: s.level })} />
              {s.label}
            </label>
          ))}
        </div>
      </fieldset>
      <fieldset className="field" disabled={disabled}>
        <legend>Directions</legend>
        <div className="segmented">
          {DIRECTION_MODES.map((d) => (
            <label key={d.id} className={value.directions === d.id ? 'active' : undefined}>
              <input type="radio" name="directions" checked={value.directions === d.id} onChange={() => onChange({ ...value, directions: d.id })} />
              {d.label}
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
        Letters flash for 150 ms, too short to move your eyes to one, and grow with distance so they stay readable.
        {value.directions === 'lr' ? ' Left and right only: like the start and end of a line of text.' : ''}
      </p>
      <ViewingSetupPanel disabled={disabled} />
    </div>
  );
}
