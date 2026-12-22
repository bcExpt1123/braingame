import type { SettingsFormProps } from '../../core/games/types';
import { FEATURE_SETS, SPEEDS, SWITCHES, TRIAL_COUNTS, type CardRulesSettings } from './settings';

export function SettingsForm({ value, onChange, disabled }: SettingsFormProps<CardRulesSettings>) {
  return (
    <div className="form-grid">
      <label className="field">
        <span>Cards</span>
        <select value={value.trials} disabled={disabled} onChange={(e) => onChange({ ...value, trials: Number(e.target.value) })}>
          {TRIAL_COUNTS.map((n) => (
            <option key={n} value={n}>
              {n} cards
            </option>
          ))}
        </select>
      </label>
      <fieldset className="field" disabled={disabled}>
        <legend>Rule changes</legend>
        <div className="segmented">
          {SWITCHES.map((s) => (
            <label key={s.id} className={value.switchEvery === s.id ? 'active' : undefined}>
              <input type="radio" name="cr-switch" checked={value.switchEvery === s.id} onChange={() => onChange({ ...value, switchEvery: s.id })} />
              {s.label} ({s.min}–{s.max} cards)
            </label>
          ))}
        </div>
      </fieldset>
      <fieldset className="field" disabled={disabled}>
        <legend>Rules about</legend>
        <div className="segmented">
          {FEATURE_SETS.map((s) => (
            <label key={s.id} className={value.features === s.id ? 'active' : undefined}>
              <input type="radio" name="cr-features" checked={value.features === s.id} onChange={() => onChange({ ...value, features: s.id })} />
              {s.label}
            </label>
          ))}
        </div>
      </fieldset>
      <fieldset className="field" disabled={disabled}>
        <legend>Time per card</legend>
        <div className="segmented">
          {SPEEDS.map((s) => (
            <label key={s.id} className={value.speed === s.id ? 'active' : undefined}>
              <input type="radio" name="cr-speed" checked={value.speed === s.id} onChange={() => onChange({ ...value, speed: s.id })} />
              {s.label} ({s.windowMs / 1000} s)
            </label>
          ))}
        </div>
      </fieldset>
      <p className="muted small">
        Press only for cards that fit the rule (e.g. "red cards" or "circles"), and let the others pass. The rule changes every few cards. Tap
        the card, or press Space or J.
      </p>
    </div>
  );
}
