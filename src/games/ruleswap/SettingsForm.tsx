import type { SettingsFormProps } from '../../core/games/types';
import { SWITCH_CHANCE, SWITCH_RATES, TRIAL_COUNTS, type RuleSwapSettings } from './settings';

export function SettingsForm({ value, onChange, disabled }: SettingsFormProps<RuleSwapSettings>) {
  return (
    <div className="form-grid">
      <fieldset className="field" disabled={disabled}>
        <legend>Trials</legend>
        <div className="segmented">
          {TRIAL_COUNTS.map((t) => (
            <label key={t} className={value.trials === t ? 'active' : undefined}>
              <input type="radio" name="rs-trials" checked={value.trials === t} onChange={() => onChange({ ...value, trials: t })} />
              {t}
            </label>
          ))}
        </div>
      </fieldset>
      <fieldset className="field" disabled={disabled}>
        <legend>Rule switches</legend>
        <div className="segmented">
          {SWITCH_RATES.map((s) => (
            <label key={s} className={value.switchRate === s ? 'active' : undefined}>
              <input type="radio" name="rs-rate" checked={value.switchRate === s} onChange={() => onChange({ ...value, switchRate: s })} />
              {s[0].toUpperCase() + s.slice(1)}
            </label>
          ))}
        </div>
        <small className="muted">
          {value.cue === 'shown' ? `${Math.round(SWITCH_CHANCE[value.switchRate] * 100)}% of trials` : 'After a run of trials'}
        </small>
      </fieldset>
      <fieldset className="field" disabled={disabled}>
        <legend>Cue</legend>
        <div className="segmented">
          {(['shown', 'hidden'] as const).map((c) => (
            <label key={c} className={value.cue === c ? 'active' : undefined}>
              <input type="radio" name="rs-cue" checked={value.cue === c} onChange={() => onChange({ ...value, cue: c })} />
              {c === 'shown' ? 'Shown' : 'Hidden'}
            </label>
          ))}
        </div>
      </fieldset>
      <p className="muted small">
        Pick the tile that matches the top one by the rule: one choice has the same shape, the other the same color. The rule changes from trial to trial.
      </p>
    </div>
  );
}
