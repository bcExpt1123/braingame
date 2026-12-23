import type { SettingsFormProps } from '../../core/games/types';
import { CLUE_SETS, ITEM_COUNTS, PUZZLE_COUNTS, type ClueLineupSettings } from './settings';

export function SettingsForm({ value, onChange, disabled }: SettingsFormProps<ClueLineupSettings>) {
  return (
    <div className="form-grid">
      <fieldset className="field" disabled={disabled}>
        <legend>Items</legend>
        <div className="segmented">
          {ITEM_COUNTS.map((n) => (
            <label key={n} className={value.items === n ? 'active' : undefined}>
              <input type="radio" name="items" checked={value.items === n} onChange={() => onChange({ ...value, items: n })} />
              {n}
            </label>
          ))}
        </div>
      </fieldset>
      <fieldset className="field" disabled={disabled}>
        <legend>Clue types</legend>
        <div className="segmented">
          {CLUE_SETS.map((c) => (
            <label key={c.id} className={value.clues === c.id ? 'active' : undefined} title={c.hint}>
              <input type="radio" name="clues" checked={value.clues === c.id} onChange={() => onChange({ ...value, clues: c.id })} />
              {c.label}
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
      <p className="muted small">
        Put the items in a row from the clues. Clue types: {CLUE_SETS.find((c) => c.id === value.clues)!.hint}. Every puzzle has exactly one answer and
        every clue is needed.
      </p>
    </div>
  );
}
