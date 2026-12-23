import type { SettingsFormProps } from '../../core/games/types';
import { BRIGHTNESSES, CENTER_LEVELS, DISTANCES, DURATIONS, type EdgeWatchSettings } from './settings';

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

export function SettingsForm({ value, onChange, disabled }: SettingsFormProps<EdgeWatchSettings>) {
  return (
    <div className="form-grid">
      <Seg legend="Light brightness" name="brightness" options={BRIGHTNESSES} value={value.brightness} label={cap} onPick={(brightness) => onChange({ ...value, brightness })} disabled={disabled} />
      <Seg legend="How far out" name="distance" options={DISTANCES} value={value.distance} label={cap} onPick={(distance) => onChange({ ...value, distance })} disabled={disabled} />
      <Seg legend="Length" name="durationSec" options={DURATIONS} value={value.durationSec} label={(s) => `${s} s`} onPick={(durationSec) => onChange({ ...value, durationSec })} disabled={disabled} />
      <Seg legend="Middle task" name="center" options={CENTER_LEVELS} value={value.center} label={cap} onPick={(center) => onChange({ ...value, center })} disabled={disabled} />
      <p className="muted small">
        Keep your eyes on the middle disc and press <kbd>Space</kbd> when it turns orange
        {value.center === 'hard' ? ' (leave it alone when it turns purple)' : ''}. Press <kbd>L</kbd> whenever you notice a faint light near the edge. Lights come at unpredictable times, and they only count in full
        while the middle task is going well.
      </p>
    </div>
  );
}
