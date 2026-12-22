import type { SettingsFormProps } from '../../core/games/types';
import { SEQUENCE_LENGTHS, START_GAPS, TRIAL_COUNTS, type ToneHuntSettings } from './settings';

export function SettingsForm({ value, onChange, disabled }: SettingsFormProps<ToneHuntSettings>) {
  return (
    <div className="form-grid">
      <fieldset className="field" disabled={disabled}>
        <legend>Tones per sequence</legend>
        <div className="segmented">
          {SEQUENCE_LENGTHS.map((n) => (
            <label key={n} className={value.length === n ? 'active' : undefined}>
              <input type="radio" name="length" checked={value.length === n} onChange={() => onChange({ ...value, length: n })} />
              {n}
            </label>
          ))}
        </div>
      </fieldset>
      <fieldset className="field" disabled={disabled}>
        <legend>Starting pitch gap</legend>
        <div className="segmented">
          {START_GAPS.map((g) => (
            <label key={g.id} className={value.gap === g.id ? 'active' : undefined}>
              <input type="radio" name="gap" checked={value.gap === g.id} onChange={() => onChange({ ...value, gap: g.id })} />
              {g.label} ({g.semitones} semitone{g.semitones > 1 ? 's' : ''})
            </label>
          ))}
        </div>
      </fieldset>
      <label className="field">
        <span>Trials</span>
        <select value={value.trials} disabled={disabled} onChange={(e) => onChange({ ...value, trials: Number(e.target.value) })}>
          {TRIAL_COUNTS.map((t) => (
            <option key={t} value={t}>
              {t}
            </option>
          ))}
        </select>
      </label>
      <p className="muted small">🔊 Turn your sound on. Hear the target tone, then tap every time it comes back in the sequence. The other tones get closer in pitch as you improve.</p>
    </div>
  );
}
