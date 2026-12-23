import type { SettingsFormProps } from '../../core/games/types';
import { CARD_COUNTS, START_TIMES, TRIAL_COUNTS, type EdgeFlashSettings } from './settings';

export function SettingsForm({ value, onChange, disabled }: SettingsFormProps<EdgeFlashSettings>) {
  const seg = (key: keyof EdgeFlashSettings, label: string, options: readonly number[], text: (n: number) => string) => (
    <fieldset className="field" disabled={disabled}>
      <legend>{label}</legend>
      <div className="segmented">
        {options.map((o) => (
          <label key={o} className={value[key] === o ? 'active' : undefined}>
            <input type="radio" name={`ef-${key}`} checked={value[key] === o} onChange={() => onChange({ ...value, [key]: o })} />
            {text(o)}
          </label>
        ))}
      </div>
    </fieldset>
  );
  return (
    <div className="form-grid">
      {seg('cards', 'Cards', CARD_COUNTS, String)}
      {seg('startMs', 'Starting flash time', START_TIMES, (n) => `${n} ms`)}
      {seg('trials', 'Trials', TRIAL_COUNTS, String)}
      <p className="muted small">
        Cards flash at spots around the edge while you look at the dot in the middle. Two of them match: tap those two. The flash gets
        shorter after a right pair and longer after a miss.
      </p>
    </div>
  );
}
