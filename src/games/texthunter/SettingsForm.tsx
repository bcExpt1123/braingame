import type { SettingsFormProps } from '../../core/games/types';
import { PASSAGE_LENGTHS } from './passages';
import { LENGTH_LABELS, limitLabel, ROUND_COUNTS, TARGET_TYPES, TIME_LIMITS, type TextHunterSettings } from './settings';

const TARGET_HELP = {
  word: 'Find an exact word in the page.',
  fact: 'Answer a question, such as a name, a date or a number, by tapping it in the page.',
  mixed: 'Words and fact questions take turns.',
} as const;

export function SettingsForm({ value, onChange, disabled }: SettingsFormProps<TextHunterSettings>) {
  return (
    <div className="form-grid">
      <fieldset className="field" disabled={disabled}>
        <legend>Target</legend>
        <div className="segmented">
          {TARGET_TYPES.map((t) => (
            <label key={t.id} className={value.target === t.id ? 'active' : undefined}>
              <input type="radio" name="target" checked={value.target === t.id} onChange={() => onChange({ ...value, target: t.id })} />
              {t.label}
            </label>
          ))}
        </div>
      </fieldset>
      <fieldset className="field" disabled={disabled}>
        <legend>Passage length</legend>
        <div className="segmented">
          {PASSAGE_LENGTHS.map((l) => (
            <label key={l} className={value.length === l ? 'active' : undefined}>
              <input type="radio" name="length" checked={value.length === l} onChange={() => onChange({ ...value, length: l })} />
              {LENGTH_LABELS[l]}
            </label>
          ))}
        </div>
      </fieldset>
      <fieldset className="field" disabled={disabled}>
        <legend>Rounds</legend>
        <div className="segmented">
          {ROUND_COUNTS.map((n) => (
            <label key={n} className={value.rounds === n ? 'active' : undefined}>
              <input type="radio" name="rounds" checked={value.rounds === n} onChange={() => onChange({ ...value, rounds: n })} />
              {n}
            </label>
          ))}
        </div>
      </fieldset>
      <fieldset className="field" disabled={disabled}>
        <legend>Time limit per round</legend>
        <div className="segmented">
          {TIME_LIMITS.map((s) => (
            <label key={s} className={value.timeLimitSec === s ? 'active' : undefined}>
              <input type="radio" name="timeLimitSec" checked={value.timeLimitSec === s} onChange={() => onChange({ ...value, timeLimitSec: s })} />
              {limitLabel(s)}
            </label>
          ))}
        </div>
      </fieldset>
      <p className="muted small">
        {TARGET_HELP[value.target]} Passages of about {value.length === 'short' ? 60 : value.length === 'medium' ? 120 : 220} words. Read the target first, then show the
        page: the clock starts when it appears.
      </p>
    </div>
  );
}
