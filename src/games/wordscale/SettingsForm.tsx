import type { SettingsFormProps } from '../../core/games/types';
import { limitText, PUZZLE_COUNTS, TIME_LIMITS, WORD_COUNTS, type WordScaleSettings } from './settings';

export function SettingsForm({ value, onChange, disabled }: SettingsFormProps<WordScaleSettings>) {
  return (
    <div className="form-grid">
      <fieldset className="field" disabled={disabled}>
        <legend>Words per scale</legend>
        <div className="segmented">
          {WORD_COUNTS.map((w) => (
            <label key={w} className={value.words === w ? 'active' : undefined}>
              <input type="radio" name="words" checked={value.words === w} onChange={() => onChange({ ...value, words: w })} />
              {w}
            </label>
          ))}
        </div>
      </fieldset>
      <div className="field-row">
        <label className="field">
          <span>Puzzles</span>
          <select value={value.puzzles} disabled={disabled} onChange={(e) => onChange({ ...value, puzzles: Number(e.target.value) })}>
            {PUZZLE_COUNTS.map((p) => (
              <option key={p} value={p}>
                {p}
              </option>
            ))}
          </select>
        </label>
        <label className="field">
          <span>Time limit</span>
          <select value={value.limitSec} disabled={disabled} onChange={(e) => onChange({ ...value, limitSec: Number(e.target.value) })}>
            {TIME_LIMITS.map((t) => (
              <option key={t} value={t}>
                {limitText(t)}
              </option>
            ))}
          </select>
        </label>
      </div>
      <p className="muted small">Tap the words from least to most (e.g. cold → mild → hot), or press 1–{value.words} for the words in the pool. Tap a placed word or press Backspace to take it back.</p>
    </div>
  );
}
