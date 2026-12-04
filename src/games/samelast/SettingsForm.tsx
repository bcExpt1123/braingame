import type { SettingsFormProps } from '../../core/games/types';
import { DURATIONS, MATCH_RATES, SYMBOL_COUNTS, type SameLastSettings } from './settings';

export function SettingsForm({ value, onChange, disabled }: SettingsFormProps<SameLastSettings>) {
  return (
    <div className="form-grid">
      <label className="field">
        <span>Time</span>
        <select value={value.durationSec} disabled={disabled} onChange={(e) => onChange({ ...value, durationSec: Number(e.target.value) })}>
          {DURATIONS.map((d) => (
            <option key={d} value={d}>
              {d} seconds
            </option>
          ))}
        </select>
      </label>
      <fieldset className="field" disabled={disabled}>
        <legend>Symbols</legend>
        <div className="segmented">
          {SYMBOL_COUNTS.map((n) => (
            <label key={n} className={value.symbols === n ? 'active' : undefined}>
              <input type="radio" name="symbols" checked={value.symbols === n} onChange={() => onChange({ ...value, symbols: n })} />
              {n}
            </label>
          ))}
        </div>
      </fieldset>
      <fieldset className="field" disabled={disabled}>
        <legend>Same as the last one</legend>
        <div className="segmented">
          {MATCH_RATES.map((p) => (
            <label key={p} className={value.matchPct === p ? 'active' : undefined}>
              <input type="radio" name="matchPct" checked={value.matchPct === p} onChange={() => onChange({ ...value, matchPct: p })} />
              {p}%
            </label>
          ))}
        </div>
      </fieldset>
      <p className="muted small">
        Is each symbol the <strong>same</strong> as the one just before it? Answer as fast as you can: ← or the No button for different, → or the
        Yes button for the same.
      </p>
    </div>
  );
}
