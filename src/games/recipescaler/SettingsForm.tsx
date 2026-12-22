import type { SettingsFormProps } from '../../core/games/types';
import { factorText, FACTORS } from './engine';
import { FACTOR_SETS, FORMATS, ROUND_COUNTS, type RecipeScalerSettings } from './settings';

export function SettingsForm({ value, onChange, disabled }: SettingsFormProps<RecipeScalerSettings>) {
  return (
    <div className="form-grid">
      <fieldset className="field" disabled={disabled}>
        <legend>Scale factors</legend>
        <div className="segmented">
          {FACTOR_SETS.map((f) => (
            <label key={f} className={value.factors === f ? 'active' : undefined}>
              <input type="radio" name="sc-factors" checked={value.factors === f} onChange={() => onChange({ ...value, factors: f })} />
              {f[0].toUpperCase() + f.slice(1)}
            </label>
          ))}
        </div>
        <small className="muted">{FACTORS[value.factors].map(factorText).join(' ')}</small>
      </fieldset>
      <fieldset className="field" disabled={disabled}>
        <legend>Amounts</legend>
        <div className="segmented">
          {FORMATS.map((f) => (
            <label key={f} className={value.format === f ? 'active' : undefined}>
              <input type="radio" name="sc-format" checked={value.format === f} onChange={() => onChange({ ...value, format: f })} />
              {f === 'fractions' ? 'Fractions (1 ½)' : 'Decimals (1.5)'}
            </label>
          ))}
        </div>
      </fieldset>
      <fieldset className="field" disabled={disabled}>
        <legend>Recipes</legend>
        <div className="segmented">
          {ROUND_COUNTS.map((n) => (
            <label key={n} className={value.rounds === n ? 'active' : undefined}>
              <input type="radio" name="sc-rounds" checked={value.rounds === n} onChange={() => onChange({ ...value, rounds: n })} />
              {n}
            </label>
          ))}
        </div>
      </fieldset>
      <p className="muted small">Each recipe is written for some servings. Work out every amount for the new number of servings.</p>
    </div>
  );
}
