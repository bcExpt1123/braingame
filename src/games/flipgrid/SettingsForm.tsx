import type { SettingsFormProps } from '../../core/games/types';
import { DIFFICULTIES, MAX_SIZE, MIN_SIZE, PATTERNS, type FlipGridSettings } from './settings';

export function SettingsForm({ value, onChange, disabled }: SettingsFormProps<FlipGridSettings>) {
  const sizes = Array.from({ length: MAX_SIZE - MIN_SIZE + 1 }, (_, i) => MIN_SIZE + i);
  return (
    <div className="form-grid">
      <fieldset className="field" disabled={disabled}>
        <legend>Board</legend>
        <div className="segmented">
          {sizes.map((n) => (
            <label key={n} className={value.size === n ? 'active' : undefined}>
              <input type="radio" name="size" checked={value.size === n} onChange={() => onChange({ ...value, size: n })} />
              {n}×{n}
            </label>
          ))}
        </div>
      </fieldset>
      <fieldset className="field" disabled={disabled}>
        <legend>Flip pattern</legend>
        <div className="segmented">
          {PATTERNS.map((p) => (
            <label key={p.id} className={value.pattern === p.id ? 'active' : undefined} title={p.hint}>
              <input type="radio" name="pattern" checked={value.pattern === p.id} onChange={() => onChange({ ...value, pattern: p.id })} />
              {p.label}
            </label>
          ))}
        </div>
      </fieldset>
      <fieldset className="field" disabled={disabled}>
        <legend>Difficulty</legend>
        <div className="segmented">
          {DIFFICULTIES.map((d) => (
            <label key={d.id} className={value.difficulty === d.id ? 'active' : undefined}>
              <input type="radio" name="difficulty" checked={value.difficulty === d.id} onChange={() => onChange({ ...value, difficulty: d.id })} />
              {d.label}
            </label>
          ))}
        </div>
      </fieldset>
      <p className="muted small">
        A tap flips the tile and {value.pattern === 'plus' ? 'the 4 beside it' : 'all 8 around it'}. Turn every tile dark. Every board can be solved.
      </p>
    </div>
  );
}
