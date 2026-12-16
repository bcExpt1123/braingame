import type { SettingsFormProps } from '../../core/games/types';
import { DIMENSIONS, MAX_N, MIN_N, TRIAL_COUNTS, type CardBackSettings } from './settings';

export function SettingsForm({ value, onChange, disabled }: SettingsFormProps<CardBackSettings>) {
  const levels = Array.from({ length: MAX_N - MIN_N + 1 }, (_, i) => MIN_N + i);
  return (
    <div className="form-grid">
      <fieldset className="field" disabled={disabled}>
        <legend>Level</legend>
        <div className="segmented">
          {levels.map((n) => (
            <label key={n} className={value.n === n ? 'active' : undefined}>
              <input type="radio" name="n" checked={value.n === n} onChange={() => onChange({ ...value, n })} />
              {n}-back
            </label>
          ))}
        </div>
      </fieldset>
      <fieldset className="field" disabled={disabled}>
        <legend>Match on</legend>
        <div className="segmented">
          {DIMENSIONS.map((d) => (
            <label key={d.id} className={value.dimension === d.id ? 'active' : undefined} title={d.hint}>
              <input type="radio" name="dimension" checked={value.dimension === d.id} onChange={() => onChange({ ...value, dimension: d.id })} />
              {d.label}
            </label>
          ))}
        </div>
      </fieldset>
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
      <p className="muted small">
        {value.dimension === 'both'
          ? 'Compare each card with the one N before it: same suit, same rank, both (the same card) or neither? Keys 1–4.'
          : `Is each card the same ${value.dimension} as the one N before it? ← or F for No, → or J for Match.`}{' '}
        The first N cards are only shown, to remember. Take your time: there is no clock, but your answer times are logged.
      </p>
    </div>
  );
}
