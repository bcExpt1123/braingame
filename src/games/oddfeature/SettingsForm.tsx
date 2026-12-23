import type { SettingsFormProps } from '../../core/games/types';
import { BOARD_TIMES, COUNTS, FEATURE_COUNTS, ROUND_COUNTS, type OddFeatureSettings } from './settings';

const FEATURE_TEXT: Record<number, string> = { 2: 'shape, color', 3: '+ pattern', 4: '+ size' };

export function SettingsForm({ value, onChange, disabled }: SettingsFormProps<OddFeatureSettings>) {
  const seg = (key: keyof OddFeatureSettings, label: string, options: readonly number[], text: (n: number) => string) => (
    <fieldset className="field" disabled={disabled}>
      <legend>{label}</legend>
      <div className="segmented">
        {options.map((o) => (
          <label key={o} className={value[key] === o ? 'active' : undefined}>
            <input type="radio" name={`of-${key}`} checked={value[key] === o} onChange={() => onChange({ ...value, [key]: o })} />
            {text(o)}
          </label>
        ))}
      </div>
    </fieldset>
  );
  return (
    <div className="form-grid">
      {seg('count', 'Objects', COUNTS, String)}
      {seg('features', 'Features that vary', FEATURE_COUNTS, (n) => `${n} (${FEATURE_TEXT[n]})`)}
      {seg('rounds', 'Boards', ROUND_COUNTS, String)}
      {seg('secondsPerBoard', 'Time per board', BOARD_TIMES, (n) => `${n} s`)}
      <p className="muted small">Every object has an identical twin except one. Find it. No single feature gives it away: look for the combination.</p>
    </div>
  );
}
