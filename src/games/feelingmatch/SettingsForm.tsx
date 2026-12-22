import type { SettingsFormProps } from '../../core/games/types';
import { canChoose, CHOICE_COUNTS, EXPRESSION_SETS, normalizeSettings, ROUNDS, setOf, SHOW_TIMES, type FeelingMatchSettings } from './settings';

export function SettingsForm({ value, onChange, disabled }: SettingsFormProps<FeelingMatchSettings>) {
  return (
    <div className="form-grid">
      <fieldset className="field" disabled={disabled}>
        <legend>Expressions</legend>
        <div className="segmented">
          {EXPRESSION_SETS.map((s) => (
            <label key={s.id} className={value.set === s.id ? 'active' : undefined}>
              {/* normalizeSettings drops the number of choices when the new set is too small for it. */}
              <input type="radio" name="set" checked={value.set === s.id} onChange={() => onChange(normalizeSettings({ ...value, set: s.id }))} />
              {s.label} ({s.expressions.length})
            </label>
          ))}
        </div>
      </fieldset>
      <fieldset className="field" disabled={disabled}>
        <legend>Choices</legend>
        <div className="segmented">
          {CHOICE_COUNTS.filter((n) => canChoose(value.set, n)).map((n) => (
            <label key={n} className={value.choices === n ? 'active' : undefined}>
              <input type="radio" name="choices" checked={value.choices === n} onChange={() => onChange({ ...value, choices: n })} />
              {n} faces
            </label>
          ))}
        </div>
      </fieldset>
      <fieldset className="field" disabled={disabled}>
        <legend>Show time</legend>
        <div className="segmented">
          {SHOW_TIMES.map((t) => (
            <label key={t} className={value.showMs === t ? 'active' : undefined}>
              <input type="radio" name="showMs" checked={value.showMs === t} onChange={() => onChange({ ...value, showMs: t })} />
              {t / 1000} s
            </label>
          ))}
        </div>
      </fieldset>
      <p className="muted small">
        A face shows for {value.showMs / 1000} s. Then pick the one of {value.choices} other people who feels the same. {ROUNDS} rounds. In this set:{' '}
        {setOf(value.set).expressions.join(', ')}.
      </p>
    </div>
  );
}
