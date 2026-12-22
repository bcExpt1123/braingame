import type { SettingsFormProps } from '../../core/games/types';
import { PIECE_SIZES, PUZZLE_TIMES, ROUND_COUNTS, type PackItSettings } from './settings';

export function SettingsForm({ value, onChange, disabled }: SettingsFormProps<PackItSettings>) {
  return (
    <div className="form-grid">
      <fieldset className="field" disabled={disabled}>
        <legend>Piece size</legend>
        <div className="segmented">
          {PIECE_SIZES.map((n) => (
            <label key={n} className={value.size === n ? 'active' : undefined}>
              <input type="radio" name="size" checked={value.size === n} onChange={() => onChange({ ...value, size: n })} />
              {n} squares
            </label>
          ))}
        </div>
      </fieldset>
      <fieldset className="field" disabled={disabled}>
        <legend>Time per puzzle</legend>
        <div className="segmented">
          {PUZZLE_TIMES.map((t) => (
            <label key={t} className={value.puzzleSec === t ? 'active' : undefined}>
              <input type="radio" name="puzzleSec" checked={value.puzzleSec === t} onChange={() => onChange({ ...value, puzzleSec: t })} />
              {t} s
            </label>
          ))}
        </div>
      </fieldset>
      <label className="field">
        <span>Rounds</span>
        <select value={value.rounds} disabled={disabled} onChange={(e) => onChange({ ...value, rounds: Number(e.target.value) })}>
          {ROUND_COUNTS.map((r) => (
            <option key={r} value={r}>
              {r}
            </option>
          ))}
        </select>
      </label>
      <label className="check">
        <input type="checkbox" checked={value.flips} disabled={disabled} onChange={(e) => onChange({ ...value, flips: e.target.checked })} />
        Allow flipped pieces
      </label>
      <p className="muted small">
        {value.flips
          ? 'Pieces may be turned over, so the right piece can be shown as a mirror image.'
          : 'Pieces only turn. Watch out: a mirror image of the gap does not fit.'}
      </p>
    </div>
  );
}
