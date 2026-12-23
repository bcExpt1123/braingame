import type { SettingsFormProps } from '../../core/games/types';
import { CHANGE_SPEEDS, DIRECTIONS, FEATURES, ROUND_SECONDS, START_GAPS, type BothSidesSettings } from './settings';

export function SettingsForm({ value, onChange, disabled }: SettingsFormProps<BothSidesSettings>) {
  return (
    <div className="form-grid">
      <fieldset className="field" disabled={disabled}>
        <legend>Match on</legend>
        <div className="segmented">
          {FEATURES.map((f) => (
            <label key={f.id} className={value.feature === f.id ? 'active' : undefined}>
              <input type="radio" name="feature" checked={value.feature === f.id} onChange={() => onChange({ ...value, feature: f.id })} />
              {f.label}
            </label>
          ))}
        </div>
      </fieldset>
      <fieldset className="field" disabled={disabled}>
        <legend>Starting gap</legend>
        <div className="segmented">
          {START_GAPS.map((g) => (
            <label key={g.level} className={value.startLevel === g.level ? 'active' : undefined}>
              <input type="radio" name="startLevel" checked={value.startLevel === g.level} onChange={() => onChange({ ...value, startLevel: g.level })} />
              {g.label}
            </label>
          ))}
        </div>
      </fieldset>
      <fieldset className="field" disabled={disabled}>
        <legend>Change speed</legend>
        <div className="segmented">
          {CHANGE_SPEEDS.map((c) => (
            <label key={c.ms} className={value.changeMs === c.ms ? 'active' : undefined} title={`New shapes every ${c.ms} ms`}>
              <input type="radio" name="changeMs" checked={value.changeMs === c.ms} onChange={() => onChange({ ...value, changeMs: c.ms })} />
              {c.label}
            </label>
          ))}
        </div>
      </fieldset>
      <fieldset className="field" disabled={disabled}>
        <legend>Sides</legend>
        <div className="segmented">
          {DIRECTIONS.map((d) => (
            <label key={d.id} className={value.direction === d.id ? 'active' : undefined}>
              <input type="radio" name="direction" checked={value.direction === d.id} onChange={() => onChange({ ...value, direction: d.id })} />
              {d.label}
            </label>
          ))}
        </div>
      </fieldset>
      <fieldset className="field" disabled={disabled}>
        <legend>Round</legend>
        <div className="segmented">
          {ROUND_SECONDS.map((s) => (
            <label key={s} className={value.roundS === s ? 'active' : undefined}>
              <input type="radio" name="roundS" checked={value.roundS === s} onChange={() => onChange({ ...value, roundS: s })} />
              {s} s
            </label>
          ))}
        </div>
      </fieldset>
      <p className="muted small">
        Keep your eyes on the dot in the middle. Two shapes, one on each side, keep changing. Press when they
        {value.feature === 'both' ? ' match in both shape and color (some share only one: don’t press for those)' : ` have the same ${value.feature}`}.
        {value.direction === 'mixed' ? ' After each match the sides switch between left–right and top–bottom.' : ''}
      </p>
    </div>
  );
}
