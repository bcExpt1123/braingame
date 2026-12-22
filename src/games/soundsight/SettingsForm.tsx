import type { SettingsFormProps } from '../../core/games/types';
import { CONFLICT_RATES, TIME_LIMITS, TRIAL_COUNTS, type SoundSightSettings } from './settings';

export function SettingsForm({ value, onChange, disabled }: SettingsFormProps<SoundSightSettings>) {
  const seg = (key: keyof SoundSightSettings, label: string, options: readonly number[], text: (n: number) => string) => (
    <fieldset className="field" disabled={disabled}>
      <legend>{label}</legend>
      <div className="segmented">
        {options.map((o) => (
          <label key={o} className={value[key] === o ? 'active' : undefined}>
            <input type="radio" name={`ss-${key}`} checked={value[key] === o} onChange={() => onChange({ ...value, [key]: o })} />
            {text(o)}
          </label>
        ))}
      </div>
    </fieldset>
  );
  return (
    <div className="form-grid">
      {seg('trials', 'Cards', TRIAL_COUNTS, String)}
      {seg('conflictPct', 'Printed word disagrees', CONFLICT_RATES, (n) => `${n}%`)}
      {seg('limitS', 'Time to answer', TIME_LIMITS, (n) => `${n} s`)}
      <p className="muted small">
        A voice says "color" or "shape", then a card appears. Pick the tile that matches the card on the dimension you heard, and ignore the
        word printed on the card. Sound on: without a speech voice the cue is shown as text.
      </p>
    </div>
  );
}
