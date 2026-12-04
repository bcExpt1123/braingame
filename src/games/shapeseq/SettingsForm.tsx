import type { SettingsFormProps } from '../../core/games/types';
import { PUZZLE_COUNTS, RULE_COUNTS, TIME_LIMITS, type ShapeSeqSettings } from './settings';

export function SettingsForm({ value, onChange, disabled }: SettingsFormProps<ShapeSeqSettings>) {
  return (
    <div className="form-grid">
      <fieldset className="field" disabled={disabled}>
        <legend>Rules at once</legend>
        <div className="segmented">
          {RULE_COUNTS.map((n) => (
            <label key={n} className={value.rules === n ? 'active' : undefined} title={`${n} of size, color, rotation and count change`}>
              <input type="radio" name="rules" checked={value.rules === n} onChange={() => onChange({ ...value, rules: n })} />
              {n}
            </label>
          ))}
        </div>
      </fieldset>
      <fieldset className="field" disabled={disabled}>
        <legend>Puzzles</legend>
        <div className="segmented">
          {PUZZLE_COUNTS.map((n) => (
            <label key={n} className={value.puzzles === n ? 'active' : undefined}>
              <input type="radio" name="puzzles" checked={value.puzzles === n} onChange={() => onChange({ ...value, puzzles: n })} />
              {n}
            </label>
          ))}
        </div>
      </fieldset>
      <fieldset className="field" disabled={disabled}>
        <legend>Time per puzzle</legend>
        <div className="segmented">
          {TIME_LIMITS.map((n) => (
            <label key={n} className={value.timeLimit === n ? 'active' : undefined}>
              <input type="radio" name="timeLimit" checked={value.timeLimit === n} onChange={() => onChange({ ...value, timeLimit: n })} />
              {n ? `${n} s` : 'None'}
            </label>
          ))}
        </div>
      </fieldset>
      <p className="muted small">
        Each row of shapes changes by {value.rules === 1 ? 'a rule' : `${value.rules} rules at once`}: size, color, rotation or count. Pick the shape that comes next
        (tap it, or press 1–4).
      </p>
    </div>
  );
}
