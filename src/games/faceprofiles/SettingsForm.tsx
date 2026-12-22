import type { SettingsFormProps } from '../../core/games/types';
import { FACT_COUNTS, PEOPLE_COUNTS, STUDY_TIMES, type FaceProfilesSettings } from './settings';

const FACT_TEXT: Record<number, string> = { 1: 'job', 2: 'job, hometown', 3: 'job, hometown, hobby' };

export function SettingsForm({ value, onChange, disabled }: SettingsFormProps<FaceProfilesSettings>) {
  const seg = (key: keyof FaceProfilesSettings, label: string, options: readonly number[], text: (n: number) => string) => (
    <fieldset className="field" disabled={disabled}>
      <legend>{label}</legend>
      <div className="segmented">
        {options.map((o) => (
          <label key={o} className={value[key] === o ? 'active' : undefined}>
            <input type="radio" name={`fp-${key}`} checked={value[key] === o} onChange={() => onChange({ ...value, [key]: o })} />
            {text(o)}
          </label>
        ))}
      </div>
    </fieldset>
  );
  return (
    <div className="form-grid">
      {seg('people', 'People', PEOPLE_COUNTS, String)}
      {seg('facts', 'Facts per person', FACT_COUNTS, (n) => `${n} (${FACT_TEXT[n]})`)}
      {seg('studyS', 'Study time per person', STUDY_TIMES, (n) => `${n} s`)}
      <p className="muted small">
        Meet each person (a face, a name and some facts), then answer one question per name and per fact, asked in different ways: "Who is the
        pilot?", "Where is Ada from?", "The person from Oslo: what is their hobby?"
      </p>
    </div>
  );
}
