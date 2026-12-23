import type { SettingsFormProps } from '../../core/games/types';
import { SETS, SPEEDS, START_LENGTHS, type SyllableChainSettings } from './settings';

export function SettingsForm({ value, onChange, disabled }: SettingsFormProps<SyllableChainSettings>) {
  return (
    <div className="form-grid">
      <fieldset className="field" disabled={disabled}>
        <legend>Starting length</legend>
        <div className="segmented">
          {START_LENGTHS.map((l) => (
            <label key={l} className={value.startLength === l ? 'active' : undefined}>
              <input type="radio" name="sc-length" checked={value.startLength === l} onChange={() => onChange({ ...value, startLength: l })} />
              {l}
            </label>
          ))}
        </div>
      </fieldset>
      <fieldset className="field" disabled={disabled}>
        <legend>Syllables</legend>
        <div className="segmented">
          {SETS.map((s) => (
            <label key={s.id} className={value.set === s.id ? 'active' : undefined} title={s.hint}>
              <input type="radio" name="sc-set" checked={value.set === s.id} onChange={() => onChange({ ...value, set: s.id })} />
              {s.label}
            </label>
          ))}
        </div>
      </fieldset>
      <fieldset className="field" disabled={disabled}>
        <legend>Speed</legend>
        <div className="segmented">
          {SPEEDS.map((s) => (
            <label key={s.id} className={value.speed === s.id ? 'active' : undefined}>
              <input type="radio" name="sc-speed" checked={value.speed === s.id} onChange={() => onChange({ ...value, speed: s.id })} />
              {s.label}
            </label>
          ))}
        </div>
      </fieldset>
      <p className="muted small">
        Sound on: listen to a series of spoken syllables, then tap them in the same order on the cards (or press their numbers). A series
        given back in full makes the next one longer. Without a speech voice the syllables are shown instead.
      </p>
    </div>
  );
}
