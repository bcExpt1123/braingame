import type { SettingsFormProps } from '../../core/games/types';
import { DIFF_TYPES, DURATIONS, effectiveType, type ShadeSpotSettings } from './settings';

export function SettingsForm({ value, onChange, disabled }: SettingsFormProps<ShadeSpotSettings>) {
  const type = effectiveType(value);
  return (
    <div className="form-grid">
      <fieldset className="field" disabled={disabled || value.lightnessOnly}>
        <legend>Difference</legend>
        <div className="segmented">
          {DIFF_TYPES.map((t) => (
            <label key={t.id} className={type === t.id ? 'active' : undefined} title={t.hint}>
              <input type="radio" name="type" checked={type === t.id} onChange={() => onChange({ ...value, type: t.id })} />
              {t.label}
            </label>
          ))}
        </div>
      </fieldset>
      <fieldset className="field" disabled={disabled}>
        <legend>Round length</legend>
        <div className="segmented">
          {DURATIONS.map((d) => (
            <label key={d} className={value.durationSec === d ? 'active' : undefined}>
              <input type="radio" name="durationSec" checked={value.durationSec === d} onChange={() => onChange({ ...value, durationSec: d })} />
              {d} s
            </label>
          ))}
        </div>
      </fieldset>
      <label className="check">
        <input type="checkbox" checked={value.lightnessOnly} disabled={disabled} onChange={(e) => onChange({ ...value, lightnessOnly: e.target.checked })} />
        Color-vision friendly: only lighter or darker tiles, never a different hue or saturation
      </label>
      <p className="muted small">{DIFF_TYPES.find((t) => t.id === type)?.hint}. Tap the odd tile before time runs out; a wrong tap costs 2 s.</p>
    </div>
  );
}
