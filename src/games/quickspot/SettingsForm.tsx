import type { SettingsFormProps } from '../../core/games/types';
import { LENGTHS, QUESTION_MODES, ROUND_COUNTS, SPEEDS, type QuickSpotSettings } from './settings';

export function SettingsForm({ value, onChange, disabled }: SettingsFormProps<QuickSpotSettings>) {
  return (
    <div className="form-grid">
      <fieldset className="field" disabled={disabled}>
        <legend>Scroll speed</legend>
        <div className="segmented">
          {SPEEDS.map((s) => (
            <label key={s.id} className={value.speed === s.id ? 'active' : undefined}>
              <input type="radio" name="speed" checked={value.speed === s.id} onChange={() => onChange({ ...value, speed: s.id })} />
              {s.label}
            </label>
          ))}
        </div>
      </fieldset>
      <fieldset className="field" disabled={disabled}>
        <legend>Strip length</legend>
        <div className="segmented">
          {LENGTHS.map((l) => (
            <label key={l.id} className={value.length === l.id ? 'active' : undefined}>
              <input type="radio" name="length" checked={value.length === l.id} onChange={() => onChange({ ...value, length: l.id })} />
              {l.label} ({l.items})
            </label>
          ))}
        </div>
      </fieldset>
      <fieldset className="field" disabled={disabled}>
        <legend>Question</legend>
        <div className="segmented">
          {QUESTION_MODES.map((q) => (
            <label key={q.id} className={value.questions === q.id ? 'active' : undefined}>
              <input type="radio" name="questions" checked={value.questions === q.id} onChange={() => onChange({ ...value, questions: q.id })} />
              {q.label}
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
      <p className="muted small">A strip of objects scrolls past once. Then answer: did a given object go by (Y / N), or how many of one shape or color went by (1–4)?</p>
    </div>
  );
}
