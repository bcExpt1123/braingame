import type { SettingsFormProps } from '../../core/games/types';
import { BANDS, START_LENGTHS, TRIAL_COUNTS, type PitchSweepsSettings } from './settings';

export function SettingsForm({ value, onChange, disabled }: SettingsFormProps<PitchSweepsSettings>) {
  return (
    <div className="form-grid">
      <fieldset className="field" disabled={disabled}>
        <legend>Starting sweep length</legend>
        <div className="segmented">
          {START_LENGTHS.map((ms) => (
            <label key={ms} className={value.startMs === ms ? 'active' : undefined}>
              <input type="radio" name="startMs" checked={value.startMs === ms} onChange={() => onChange({ ...value, startMs: ms })} />
              {ms} ms
            </label>
          ))}
        </div>
      </fieldset>
      <fieldset className="field" disabled={disabled}>
        <legend>Frequency range</legend>
        <div className="segmented">
          {BANDS.map((b) => (
            <label key={b.id} className={value.band === b.id ? 'active' : undefined} title={`${b.lowHz}–${b.highHz} Hz`}>
              <input type="radio" name="band" checked={value.band === b.id} onChange={() => onChange({ ...value, band: b.id })} />
              {b.label} ({b.lowHz}–{b.highHz} Hz)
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
      <p className="muted small">🔊 Turn your sound on. Two quick sweeps play, each rising or falling in pitch. Pick the pattern (keys 1–4). Right answers make the sweeps shorter.</p>
    </div>
  );
}
