import type { SettingsFormProps } from '../../core/games/types';
import { ROUND_COUNTS, STARTS, STUDY_TIMES, type WhatsNewSettings } from './settings';

export function SettingsForm({ value, onChange, disabled }: SettingsFormProps<WhatsNewSettings>) {
  return (
    <div className="form-grid">
      <fieldset className="field" disabled={disabled}>
        <legend>Objects at the start</legend>
        <div className="segmented">
          {STARTS.map((n) => (
            <label key={n} className={value.start === n ? 'active' : undefined}>
              <input type="radio" name="start" checked={value.start === n} onChange={() => onChange({ ...value, start: n })} />
              {n}
            </label>
          ))}
        </div>
      </fieldset>
      <fieldset className="field" disabled={disabled}>
        <legend>Study time</legend>
        <div className="segmented">
          {STUDY_TIMES.map((s) => (
            <label key={s.id} className={value.study === s.id ? 'active' : undefined} title={`${s.perObjectMs / 1000} s per object, at least 1.5 s`}>
              <input type="radio" name="study" checked={value.study === s.id} onChange={() => onChange({ ...value, study: s.id })} />
              {s.label} ({s.perObjectMs / 1000} s each)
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
      <p className="muted small">Study the scene; it hides and comes back with one new object. Tap the new one. Every round adds one more, so the scene grows from {value.start} to {value.start + value.rounds} objects.</p>
    </div>
  );
}
