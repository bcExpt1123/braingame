import type { SettingsFormProps } from '../../core/games/types';
import { SET_COUNTS, START_SIZES, SUM_LEVELS, SUM_TIMES, type SumsLettersSettings } from './settings';

export function SettingsForm({ value, onChange, disabled }: SettingsFormProps<SumsLettersSettings>) {
  return (
    <div className="form-grid">
      <fieldset className="field" disabled={disabled}>
        <legend>Starting set size</legend>
        <div className="segmented">
          {START_SIZES.map((n) => (
            <label key={n} className={value.startSize === n ? 'active' : undefined}>
              <input type="radio" name="startSize" checked={value.startSize === n} onChange={() => onChange({ ...value, startSize: n })} />
              {n}
            </label>
          ))}
        </div>
      </fieldset>
      <fieldset className="field" disabled={disabled}>
        <legend>Sums</legend>
        <div className="segmented">
          {SUM_LEVELS.map((l) => (
            <label key={l.id} className={value.sums === l.id ? 'active' : undefined} title={l.example}>
              <input type="radio" name="sums" checked={value.sums === l.id} onChange={() => onChange({ ...value, sums: l.id })} />
              {l.label}
            </label>
          ))}
        </div>
      </fieldset>
      <fieldset className="field" disabled={disabled}>
        <legend>Time per sum</legend>
        <div className="segmented">
          {SUM_TIMES.map((ms) => (
            <label key={ms} className={value.sumMs === ms ? 'active' : undefined}>
              <input type="radio" name="sumMs" checked={value.sumMs === ms} onChange={() => onChange({ ...value, sumMs: ms })} />
              {ms / 1000} s
            </label>
          ))}
        </div>
      </fieldset>
      <fieldset className="field" disabled={disabled}>
        <legend>Sets</legend>
        <div className="segmented">
          {SET_COUNTS.map((n) => (
            <label key={n} className={value.sets === n ? 'active' : undefined}>
              <input type="radio" name="sets" checked={value.sets === n} onChange={() => onChange({ ...value, sets: n })} />
              {n}
            </label>
          ))}
        </div>
      </fieldset>
      <p className="muted small">
        Say whether each sum is right (e.g. {SUM_LEVELS.find((l) => l.id === value.sums)!.example}), then remember the letter that follows. After the set, recall the
        letters in order. The sums keep you from repeating the letters to yourself; letters only count in full when at least 85% of the sums are right.
      </p>
    </div>
  );
}
