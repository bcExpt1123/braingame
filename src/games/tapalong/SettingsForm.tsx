import type { SettingsFormProps } from '../../core/games/types';
import { BPM, START_LENGTHS, TEMPOS, TOLERANCE_MS, TOLERANCES, type TapAlongSettings } from './settings';

export function SettingsForm({ value, onChange, disabled }: SettingsFormProps<TapAlongSettings>) {
  return (
    <div className="form-grid">
      <fieldset className="field" disabled={disabled}>
        <legend>First melody</legend>
        <div className="segmented">
          {START_LENGTHS.map((l) => (
            <label key={l} className={value.startLength === l ? 'active' : undefined}>
              <input type="radio" name="ta-length" checked={value.startLength === l} onChange={() => onChange({ ...value, startLength: l })} />
              {l} notes
            </label>
          ))}
        </div>
      </fieldset>
      <fieldset className="field" disabled={disabled}>
        <legend>Tempo</legend>
        <div className="segmented">
          {TEMPOS.map((t) => (
            <label key={t} className={value.tempo === t ? 'active' : undefined}>
              <input type="radio" name="ta-tempo" checked={value.tempo === t} onChange={() => onChange({ ...value, tempo: t })} />
              {t[0].toUpperCase() + t.slice(1)} ({BPM[t]} bpm)
            </label>
          ))}
        </div>
      </fieldset>
      <fieldset className="field" disabled={disabled}>
        <legend>Timing</legend>
        <div className="segmented">
          {TOLERANCES.map((t) => (
            <label key={t} className={value.tolerance === t ? 'active' : undefined}>
              <input type="radio" name="ta-tolerance" checked={value.tolerance === t} onChange={() => onChange({ ...value, tolerance: t })} />
              {t[0].toUpperCase() + t.slice(1)} (±{TOLERANCE_MS[t]} ms)
            </label>
          ))}
        </div>
      </fieldset>
      <p className="muted small">
        Sound on: a short melody plays, then you tap its rhythm back on one big key. Each tap plays the next note. A melody tapped back in
        full makes the next one a note longer. 10 melodies.
      </p>
    </div>
  );
}
