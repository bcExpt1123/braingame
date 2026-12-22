import type { SettingsFormProps } from '../../core/games/types';
import { OPTION_COUNTS, QUESTION_COUNTS, QUESTION_TIMES, type SynonymSettings } from './settings';

export function SettingsForm({ value, onChange, disabled }: SettingsFormProps<SynonymSettings>) {
  return (
    <div className="form-grid">
      <fieldset className="field" disabled={disabled}>
        <legend>Options</legend>
        <div className="segmented">
          {OPTION_COUNTS.map((o) => (
            <label key={o} className={value.options === o ? 'active' : undefined}>
              <input type="radio" name="options" checked={value.options === o} onChange={() => onChange({ ...value, options: o })} />
              {o}
            </label>
          ))}
        </div>
      </fieldset>
      <div className="field-row">
        <label className="field">
          <span>Words</span>
          <select value={value.questions} disabled={disabled} onChange={(e) => onChange({ ...value, questions: Number(e.target.value) })}>
            {QUESTION_COUNTS.map((q) => (
              <option key={q} value={q}>
                {q}
              </option>
            ))}
          </select>
        </label>
        <label className="field">
          <span>Time per word</span>
          <select value={value.questionSec} disabled={disabled} onChange={(e) => onChange({ ...value, questionSec: Number(e.target.value) })}>
            {QUESTION_TIMES.map((t) => (
              <option key={t} value={t}>
                {t} seconds
              </option>
            ))}
          </select>
        </label>
      </div>
      <p className="muted small">One option means the same as the word; the others are its opposite, a look-alike or a related word. Tap it or press 1–{value.options}.</p>
    </div>
  );
}
