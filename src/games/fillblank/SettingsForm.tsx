import type { SettingsFormProps } from '../../core/games/types';
import { LEVELS, QUESTION_COUNTS, QUESTION_TIMES, type FillBlankSettings } from './settings';

export function SettingsForm({ value, onChange, disabled }: SettingsFormProps<FillBlankSettings>) {
  return (
    <div className="form-grid">
      <fieldset className="field" disabled={disabled}>
        <legend>Level</legend>
        <div className="segmented">
          {LEVELS.map((l) => (
            <label key={l.id} className={value.level === l.id ? 'active' : undefined} title={l.hint}>
              <input type="radio" name="level" checked={value.level === l.id} onChange={() => onChange({ ...value, level: l.id })} />
              {l.label}
            </label>
          ))}
        </div>
      </fieldset>
      <div className="field-row">
        <label className="field">
          <span>Questions</span>
          <select value={value.questions} disabled={disabled} onChange={(e) => onChange({ ...value, questions: Number(e.target.value) })}>
            {QUESTION_COUNTS.map((q) => (
              <option key={q} value={q}>
                {q}
              </option>
            ))}
          </select>
        </label>
        <label className="field">
          <span>Time per question</span>
          <select value={value.questionSec} disabled={disabled} onChange={(e) => onChange({ ...value, questionSec: Number(e.target.value) })}>
            {QUESTION_TIMES.map((t) => (
              <option key={t} value={t}>
                {t} seconds
              </option>
            ))}
          </select>
        </label>
      </div>
      <p className="muted small">{LEVELS.find((l) => l.id === value.level)?.hint}. Tap the word that fits best, or press 1–4.</p>
    </div>
  );
}
