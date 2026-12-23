import type { SettingsFormProps } from '../../core/games/types';
import { FLASH_TIMES, QUESTIONS, TRIAL_COUNTS, type WordSpanSettings } from './settings';
import { WORD_LENGTHS } from './words';

export function SettingsForm({ value, onChange, disabled }: SettingsFormProps<WordSpanSettings>) {
  return (
    <div className="form-grid">
      <fieldset className="field" disabled={disabled}>
        <legend>Question</legend>
        <div className="segmented">
          {QUESTIONS.map((q) => (
            <label key={q.id} className={value.question === q.id ? 'active' : undefined}>
              <input type="radio" name="question" checked={value.question === q.id} onChange={() => onChange({ ...value, question: q.id })} />
              {q.label}
            </label>
          ))}
        </div>
      </fieldset>
      <fieldset className="field" disabled={disabled}>
        <legend>Word length (letters)</legend>
        <div className="segmented">
          {WORD_LENGTHS.map((n) => (
            <label key={n} className={value.length === n ? 'active' : undefined}>
              <input type="radio" name="length" checked={value.length === n} onChange={() => onChange({ ...value, length: n })} />
              {n}
            </label>
          ))}
        </div>
      </fieldset>
      <fieldset className="field" disabled={disabled}>
        <legend>Flash time</legend>
        <div className="segmented">
          {FLASH_TIMES.map((n) => (
            <label key={n} className={value.flashMs === n ? 'active' : undefined}>
              <input type="radio" name="flashMs" checked={value.flashMs === n} onChange={() => onChange({ ...value, flashMs: n })} />
              {n} ms
            </label>
          ))}
        </div>
      </fieldset>
      <fieldset className="field" disabled={disabled}>
        <legend>Flashes</legend>
        <div className="segmented">
          {TRIAL_COUNTS.map((n) => (
            <label key={n} className={value.trials === n ? 'active' : undefined}>
              <input type="radio" name="trials" checked={value.trials === n} onChange={() => onChange({ ...value, trials: n })} />
              {n}
            </label>
          ))}
        </div>
      </fieldset>
      <p className="muted small">
        {value.question === 'same'
          ? 'Say whether the two words were the same (S or ←) or different (D or →). Different words have the same length and, where possible, the same first letter.'
          : 'Pick the two words you saw from six of the same length (keys 1–6).'}{' '}
        Flashes are shorter than it takes to move your eyes, so keep them on the dot. The gap widens after two right in a row and stays on your screen.
      </p>
    </div>
  );
}
