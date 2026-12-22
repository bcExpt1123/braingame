import type { SettingsFormProps } from '../../core/games/types';
import { ViewingSetupPanel } from '../../core/viewing/ViewingSetupPanel';
import { DISTANCES, SIDE_MODES, START_SPACINGS, TRIAL_COUNTS, type TightLettersSettings } from './settings';

export function SettingsForm({ value, onChange, disabled }: SettingsFormProps<TightLettersSettings>) {
  return (
    <div className="form-grid">
      <fieldset className="field" disabled={disabled}>
        <legend>Distance from the dot</legend>
        <div className="segmented">
          {DISTANCES.map((d) => (
            <label key={d.value} className={value.distance === d.value ? 'active' : undefined}>
              <input type="radio" name="distance" checked={value.distance === d.value} onChange={() => onChange({ ...value, distance: d.value })} />
              {d.label}
            </label>
          ))}
        </div>
      </fieldset>
      <fieldset className="field" disabled={disabled}>
        <legend>Starting spacing</legend>
        <div className="segmented">
          {START_SPACINGS.map((s) => (
            <label key={s.index} className={value.startSpacing === s.index ? 'active' : undefined}>
              <input type="radio" name="startSpacing" checked={value.startSpacing === s.index} onChange={() => onChange({ ...value, startSpacing: s.index })} />
              {s.label}
            </label>
          ))}
        </div>
      </fieldset>
      <fieldset className="field" disabled={disabled}>
        <legend>Side</legend>
        <div className="segmented">
          {SIDE_MODES.map((s) => (
            <label key={s.id} className={value.side === s.id ? 'active' : undefined}>
              <input type="radio" name="side" checked={value.side === s.id} onChange={() => onChange({ ...value, side: s.id })} />
              {s.label}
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
        Three letters flash for 150 ms, then a mask. Name the middle one. The distance stays put; the letters squeeze closer together as you improve.
        {value.side === 'both' ? ' The side is random each time (half each, never more than 3 in a row), so looking ahead doesn’t help.' : ''}
      </p>
      <ViewingSetupPanel disabled={disabled} />
    </div>
  );
}
