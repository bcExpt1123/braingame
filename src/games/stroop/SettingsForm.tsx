import type { SettingsFormProps } from '../../core/games/types';
import { MAX_COLORS, MIN_COLORS, MISMATCH_SHARES, TRIAL_COUNTS, type StroopSettings } from './settings';

export function SettingsForm({ value, onChange, disabled }: SettingsFormProps<StroopSettings>) {
  const colorCounts = Array.from({ length: MAX_COLORS - MIN_COLORS + 1 }, (_, i) => MIN_COLORS + i);
  return (
    <div className="form-grid">
      <label className="field">
        <span>Trials</span>
        <select value={value.trials} disabled={disabled} onChange={(e) => onChange({ ...value, trials: Number(e.target.value) })}>
          {TRIAL_COUNTS.map((n) => (
            <option key={n} value={n}>
              {n} trials{n === 24 ? ' (classic)' : ''}
            </option>
          ))}
        </select>
      </label>
      <fieldset className="field" disabled={disabled}>
        <legend>Colors</legend>
        <div className="segmented">
          {colorCounts.map((n) => (
            <label key={n} className={value.colors === n ? 'active' : undefined}>
              <input type="radio" name="colors" checked={value.colors === n} onChange={() => onChange({ ...value, colors: n })} />
              {n}
            </label>
          ))}
        </div>
      </fieldset>
      <fieldset className="field" disabled={disabled}>
        <legend>Word and ink differ</legend>
        <div className="segmented">
          {MISMATCH_SHARES.map((p) => (
            <label key={p} className={value.mismatchPct === p ? 'active' : undefined}>
              <input type="radio" name="mismatch" checked={value.mismatchPct === p} onChange={() => onChange({ ...value, mismatchPct: p })} />
              {p}% of trials
            </label>
          ))}
        </div>
      </fieldset>
      <p className="muted small">Answer with the color of the ink, not the word. Number keys 1–{value.colors} pick the buttons from left to right.</p>
    </div>
  );
}
