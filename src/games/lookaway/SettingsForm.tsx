import type { SettingsFormProps } from '../../core/games/types';
import { MODES, START_DISPLAY_MS, TRIAL_COUNTS, type LookAwaySettings } from './settings';

export function SettingsForm({ value, onChange, disabled }: SettingsFormProps<LookAwaySettings>) {
  return (
    <div className="form-grid">
      <fieldset className="field" disabled={disabled}>
        <legend>Mode</legend>
        <div className="segmented">
          {MODES.map((m) => (
            <label key={m.id} className={value.mode === m.id ? 'active' : undefined} title={m.hint}>
              <input type="radio" name="mode" checked={value.mode === m.id} onChange={() => onChange({ ...value, mode: m.id })} />
              {m.label}
            </label>
          ))}
        </div>
      </fieldset>
      <fieldset className="field" disabled={disabled}>
        <legend>Starting display time</legend>
        <div className="segmented">
          {START_DISPLAY_MS.map((d) => (
            <label key={d} className={value.startDisplayMs === d ? 'active' : undefined}>
              <input type="radio" name="startDisplayMs" checked={value.startDisplayMs === d} onChange={() => onChange({ ...value, startDisplayMs: d })} />
              {d} ms
            </label>
          ))}
        </div>
      </fieldset>
      <fieldset className="field" disabled={disabled}>
        <legend>Trials</legend>
        <div className="segmented">
          {TRIAL_COUNTS.map((n) => (
            <label key={n} className={value.trials === n ? 'active' : undefined}>
              <input type="radio" name="trials" checked={value.trials === n} onChange={() => onChange({ ...value, trials: n })} />
              {n}
            </label>
          ))}
        </div>
      </fieldset>
      <p className="muted small">{MODES.find((m) => m.id === value.mode)?.hint}. Answer which way the arrow pointed with the arrow keys or the buttons.</p>
    </div>
  );
}
