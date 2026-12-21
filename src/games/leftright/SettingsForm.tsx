import type { SettingsFormProps } from '../../core/games/types';
import { ANGLE_MODES, SHAPES, SHAPE_IDS, TRIAL_COUNTS, type LeftRightSettings, type ShapeKind } from './settings';

export function SettingsForm({ value, onChange, disabled }: SettingsFormProps<LeftRightSettings>) {
  const toggleShape = (id: ShapeKind) => {
    const on = value.shapes.includes(id);
    // At least one shape stays picked.
    if (on && value.shapes.length === 1) return;
    const next = SHAPE_IDS.filter((s) => (s === id ? !on : value.shapes.includes(s)));
    onChange({ ...value, shapes: next });
  };
  return (
    <div className="form-grid">
      <label className="field">
        <span>Trials</span>
        <select value={value.trials} disabled={disabled} onChange={(e) => onChange({ ...value, trials: Number(e.target.value) })}>
          {TRIAL_COUNTS.map((n) => (
            <option key={n} value={n}>
              {n} trials
            </option>
          ))}
        </select>
      </label>
      <fieldset className="field" disabled={disabled}>
        <legend>Angles</legend>
        <div className="segmented">
          {ANGLE_MODES.map((m) => (
            <label key={m.id} className={value.angles === m.id ? 'active' : undefined} title={m.hint}>
              <input type="radio" name="angles" checked={value.angles === m.id} onChange={() => onChange({ ...value, angles: m.id })} />
              {m.label}
            </label>
          ))}
        </div>
      </fieldset>
      <fieldset className="field" disabled={disabled}>
        <legend>Shapes</legend>
        <div className="segmented">
          {SHAPES.map((s) => {
            const on = value.shapes.includes(s.id);
            return (
              <label key={s.id} className={on ? 'active' : undefined} title={s.hint}>
                <input type="checkbox" checked={on} onChange={() => toggleShape(s.id)} />
                {s.label}
              </label>
            );
          })}
        </div>
      </fieldset>
      <p className="muted small">
        Hands show their back (nails up), feet are footprints, figures are seen from behind and cars from above. Answer Left with ← and Right with →.
      </p>
    </div>
  );
}
