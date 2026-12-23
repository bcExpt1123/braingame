import type { SettingsFormProps } from '../../core/games/types';
import { BANDS, DURATIONS, maxTaps, POT_COUNTS, SPEEDS, type GreenhouseSettings } from './settings';

const cap = (s: string) => s[0].toUpperCase() + s.slice(1);

function Seg<T extends string | number>({ legend, name, options, value, label, onPick, disabled }: { legend: string; name: string; options: readonly T[]; value: T; label: (v: T) => string; onPick: (v: T) => void; disabled: boolean }) {
  return (
    <fieldset className="field" disabled={disabled}>
      <legend>{legend}</legend>
      <div className="segmented">
        {options.map((o) => (
          <label key={String(o)} className={value === o ? 'active' : undefined}>
            <input type="radio" name={name} checked={value === o} onChange={() => onPick(o)} />
            {label(o)}
          </label>
        ))}
      </div>
    </fieldset>
  );
}

export function SettingsForm({ value, onChange, disabled }: SettingsFormProps<GreenhouseSettings>) {
  return (
    <div className="form-grid">
      <Seg legend="Pots" name="pots" options={POT_COUNTS} value={value.pots} label={String} onPick={(pots) => onChange({ ...value, pots })} disabled={disabled} />
      <Seg legend="Length" name="durationSec" options={DURATIONS} value={value.durationSec} label={(s) => `${s} s`} onPick={(durationSec) => onChange({ ...value, durationSec })} disabled={disabled} />
      <Seg legend="Fill speed" name="speed" options={SPEEDS} value={value.speed} label={cap} onPick={(speed) => onChange({ ...value, speed })} disabled={disabled} />
      <Seg legend="Target band" name="band" options={BANDS} value={value.band} label={cap} onPick={(band) => onChange({ ...value, band })} disabled={disabled} />
      <p className="muted small">
        Each pot fills at its own speed. Stop inside the green band to bloom; past it the plant drowns, and a plant left waiting too long wilts. Only{' '}
        {maxTaps(value.pots)} tap{maxTaps(value.pots) === 1 ? '' : 's'} can run at once, so plan which pot to water next. Later plants fill faster and have narrower bands.
      </p>
    </div>
  );
}
