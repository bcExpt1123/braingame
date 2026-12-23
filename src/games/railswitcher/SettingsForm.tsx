import type { SettingsFormProps } from '../../core/games/types';
import { DURATIONS, STATION_COUNTS, TRAIN_SPEEDS, type RailSwitcherSettings } from './settings';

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

export function SettingsForm({ value, onChange, disabled }: SettingsFormProps<RailSwitcherSettings>) {
  return (
    <div className="form-grid">
      <Seg legend="Stations" name="stations" options={STATION_COUNTS} value={value.stations} label={String} onPick={(stations) => onChange({ ...value, stations })} disabled={disabled} />
      <Seg legend="Length" name="durationSec" options={DURATIONS} value={value.durationSec} label={(s) => `${s} s`} onPick={(durationSec) => onChange({ ...value, durationSec })} disabled={disabled} />
      <Seg legend="Train speed" name="speed" options={TRAIN_SPEEDS} value={value.speed} label={cap} onPick={(speed) => onChange({ ...value, speed })} disabled={disabled} />
      <p className="muted small">Three stations are open at the start and the rest open during the round. Trains come quicker and run faster as it goes on. A train takes each switch the way it points when the train gets there.</p>
    </div>
  );
}
