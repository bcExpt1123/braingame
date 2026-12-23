import type { SettingsFormProps } from '../../core/games/types';
import { prefersReducedMotion } from '../driftdots/motion';
import { PATCH_COUNTS, START_DISTANCES, TRIAL_COUNTS, VIEW_TIMES, type EdgeMotionSettings } from './settings';

export function SettingsForm({ value, onChange, disabled }: SettingsFormProps<EdgeMotionSettings>) {
  return (
    <div className="form-grid">
      <fieldset className="field" disabled={disabled}>
        <legend>Patches</legend>
        <div className="segmented">
          {PATCH_COUNTS.map((n) => (
            <label key={n} className={value.patches === n ? 'active' : undefined}>
              <input type="radio" name="patches" checked={value.patches === n} onChange={() => onChange({ ...value, patches: n })} />
              {n}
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
        <legend>Starting distance</legend>
        <div className="segmented">
          {START_DISTANCES.map((d) => (
            <label key={d.index} className={value.startDistance === d.index ? 'active' : undefined}>
              <input type="radio" name="startDistance" checked={value.startDistance === d.index} onChange={() => onChange({ ...value, startDistance: d.index })} />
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
        Patches of dots sit in a ring around the middle and all drift the same way, except one that drifts at an angle. Keep your eyes on the middle, then
        tap the odd patch (or press its number). As you improve, the ring moves out and the angle gets smaller.
      </p>
      {prefersReducedMotion() && (
        <p className="em-warning-form small" role="note">
          This game needs movement. Your device asks for reduced motion, so the dots will move at half speed.
        </p>
      )}
    </div>
  );
}
