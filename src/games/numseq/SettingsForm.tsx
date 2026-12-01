import type { SettingsFormProps } from '../../core/games/types';
import { PATTERN_SETS, PUZZLE_COUNTS, type NumSeqSettings } from './settings';

export function SettingsForm({ value, onChange, disabled }: SettingsFormProps<NumSeqSettings>) {
  return (
    <div className="form-grid">
      <label className="field">
        <span>Puzzles</span>
        <select value={value.puzzles} disabled={disabled} onChange={(e) => onChange({ ...value, puzzles: Number(e.target.value) })}>
          {PUZZLE_COUNTS.map((n) => (
            <option key={n} value={n}>
              {n} puzzles
            </option>
          ))}
        </select>
      </label>
      <fieldset className="field" disabled={disabled}>
        <legend>Patterns</legend>
        <div className="segmented">
          {PATTERN_SETS.map((p) => (
            <label key={p.id} className={value.patterns === p.id ? 'active' : undefined} title={p.hint}>
              <input type="radio" name="patterns" checked={value.patterns === p.id} onChange={() => onChange({ ...value, patterns: p.id })} />
              {p.label}
            </label>
          ))}
        </div>
      </fieldset>
      <p className="muted small">
        {value.patterns === 'all'
          ? 'Same step, multiply, two sequences woven together, growing steps, sums of the two before, squares, and alternating operations.'
          : 'Same step, multiply, and two sequences woven together.'}{' '}
        Type the next number; a right answer is taken as soon as it is typed.
      </p>
    </div>
  );
}
