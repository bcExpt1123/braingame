import type { SettingsFormProps } from '../../core/games/types';
import { LENGTHS, RESPONSE_MS, SWITCH_RATES, type TwoRulesSettings } from './settings';

export function SettingsForm({ value, onChange, disabled }: SettingsFormProps<TwoRulesSettings>) {
  return (
    <div className="form-grid">
      <fieldset className="field" disabled={disabled}>
        <legend>Length</legend>
        <div className="segmented">
          {LENGTHS.map((l) => (
            <label key={l.id} className={value.length === l.id ? 'active' : undefined}>
              <input type="radio" name="length" checked={value.length === l.id} onChange={() => onChange({ ...value, length: l.id })} />
              {l.label}
            </label>
          ))}
        </div>
      </fieldset>
      <fieldset className="field" disabled={disabled}>
        <legend>Rule switches</legend>
        <div className="segmented">
          {SWITCH_RATES.map((p) => (
            <label key={p} className={value.switchPct === p ? 'active' : undefined}>
              <input type="radio" name="switchPct" checked={value.switchPct === p} onChange={() => onChange({ ...value, switchPct: p })} />
              {p}% of cards
            </label>
          ))}
        </div>
      </fieldset>
      <p className="muted small">
        A card in the <strong>top</strong> half: is the number <strong>even</strong>? In the <strong>bottom</strong> half: is the letter a{' '}
        <strong>vowel</strong>? ← or No, → or Yes. You have {RESPONSE_MS / 1000} s per card.
      </p>
    </div>
  );
}
