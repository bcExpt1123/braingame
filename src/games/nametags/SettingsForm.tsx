import type { SettingsFormProps } from '../../core/games/types';
import { ROUNDS } from './engine';
import { PEOPLE_COUNTS, STUDY_TIMES, type NameTagsSettings } from './settings';

export function SettingsForm({ value, onChange, disabled }: SettingsFormProps<NameTagsSettings>) {
  return (
    <div className="form-grid">
      <fieldset className="field" disabled={disabled}>
        <legend>People per round</legend>
        <div className="segmented">
          {PEOPLE_COUNTS.map((n) => (
            <label key={n} className={value.people === n ? 'active' : undefined}>
              <input type="radio" name="people" checked={value.people === n} onChange={() => onChange({ ...value, people: n })} />
              {n}
            </label>
          ))}
        </div>
      </fieldset>
      <fieldset className="field" disabled={disabled}>
        <legend>Study time</legend>
        <div className="segmented">
          {STUDY_TIMES.map((s) => (
            <label key={s.id} className={value.study === s.id ? 'active' : undefined}>
              <input type="radio" name="study" checked={value.study === s.id} onChange={() => onChange({ ...value, study: s.id })} />
              {s.label} ({s.ms / 1000} s each)
            </label>
          ))}
        </div>
      </fieldset>
      <fieldset className="field" disabled={disabled}>
        <legend>Remember</legend>
        <div className="segmented">
          <label className={value.details === 'name' ? 'active' : undefined}>
            <input type="radio" name="details" checked={value.details === 'name'} onChange={() => onChange({ ...value, details: 'name' })} />
            Names
          </label>
          <label className={value.details === 'job' ? 'active' : undefined}>
            <input type="radio" name="details" checked={value.details === 'job'} onChange={() => onChange({ ...value, details: 'job' })} />
            Name + job
          </label>
        </div>
      </fieldset>
      <p className="muted small">
        {ROUNDS} rounds. Meet each person, then they come back in a different order: pick {value.details === 'job' ? 'the name and the job' : 'the name'} of each.
      </p>
    </div>
  );
}
