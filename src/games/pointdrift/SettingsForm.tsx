import type { SettingsFormProps } from '../../core/games/types';
import { SPEEDS, SWITCH_CHANCE, SWITCH_RATES, TRIAL_COUNTS, type PointDriftSettings } from './settings';

export function SettingsForm({ value, onChange, disabled }: SettingsFormProps<PointDriftSettings>) {
  const cap = (s: string) => s[0].toUpperCase() + s.slice(1);
  return (
    <div className="form-grid">
      <fieldset className="field" disabled={disabled}>
        <legend>Trials</legend>
        <div className="segmented">
          {TRIAL_COUNTS.map((t) => (
            <label key={t} className={value.trials === t ? 'active' : undefined}>
              <input type="radio" name="pd-trials" checked={value.trials === t} onChange={() => onChange({ ...value, trials: t })} />
              {t}
            </label>
          ))}
        </div>
      </fieldset>
      <fieldset className="field" disabled={disabled}>
        <legend>Color switches</legend>
        <div className="segmented">
          {SWITCH_RATES.map((s) => (
            <label key={s} className={value.switchRate === s ? 'active' : undefined}>
              <input type="radio" name="pd-rate" checked={value.switchRate === s} onChange={() => onChange({ ...value, switchRate: s })} />
              {cap(s)}
            </label>
          ))}
        </div>
        <small className="muted">{Math.round(SWITCH_CHANCE[value.switchRate] * 100)}% of trials</small>
      </fieldset>
      <fieldset className="field" disabled={disabled}>
        <legend>Leaf speed</legend>
        <div className="segmented">
          {SPEEDS.map((s) => (
            <label key={s} className={value.speed === s ? 'active' : undefined}>
              <input type="radio" name="pd-speed" checked={value.speed === s} onChange={() => onChange({ ...value, speed: s })} />
              {cap(s)}
            </label>
          ))}
        </div>
      </fieldset>
      <p className="muted small">
        Orange leaves: answer the way they <strong>point</strong>. Green leaves: answer the way they <strong>move</strong>. Usually the two differ.
      </p>
    </div>
  );
}
