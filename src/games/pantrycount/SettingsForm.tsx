import type { SettingsFormProps } from '../../core/games/types';
import { EVENT_COUNTS, EVENT_MS, ROUND_COUNTS, SPEEDS, TYPE_COUNTS, type PantryCountSettings } from './settings';

export function SettingsForm({ value, onChange, disabled }: SettingsFormProps<PantryCountSettings>) {
  const seg = <K extends keyof PantryCountSettings>(key: K, label: string, options: readonly PantryCountSettings[K][], text: (o: PantryCountSettings[K]) => string) => (
    <fieldset className="field" disabled={disabled}>
      <legend>{label}</legend>
      <div className="segmented">
        {options.map((o) => (
          <label key={String(o)} className={value[key] === o ? 'active' : undefined}>
            <input type="radio" name={`pc-${key}`} checked={value[key] === o} onChange={() => onChange({ ...value, [key]: o })} />
            {text(o)}
          </label>
        ))}
      </div>
    </fieldset>
  );
  return (
    <div className="form-grid">
      {seg('types', 'Item types', TYPE_COUNTS, String)}
      {seg('events', 'Moves per round', EVENT_COUNTS, String)}
      {seg('speed', 'Speed', SPEEDS, (s) => `${s[0].toUpperCase()}${s.slice(1)} (${EVENT_MS[s] / 1000} s)`)}
      {seg('rounds', 'Rounds', ROUND_COUNTS, String)}
      <p className="muted small">
        Items go into a closed box and come out again, one at a time. Keep count, then say how many of one item are left inside.
      </p>
    </div>
  );
}
