import type { SettingsFormProps } from '../../core/games/types';
import { FLASH_MS, LENGTHS, STRIPES, type FaintFindSettings } from './settings';

export function SettingsForm({ value, onChange, disabled }: SettingsFormProps<FaintFindSettings>) {
  return (
    <div className="form-grid">
      <fieldset className="field" disabled={disabled}>
        <legend>Stripe width</legend>
        <div className="segmented">
          {STRIPES.map((s) => (
            <label key={s.id} className={value.stripe === s.id ? 'active' : undefined} title={s.hint}>
              <input type="radio" name="stripe" checked={value.stripe === s.id} onChange={() => onChange({ ...value, stripe: s.id })} />
              {s.label}
            </label>
          ))}
        </div>
      </fieldset>
      <fieldset className="field" disabled={disabled}>
        <legend>Flash time</legend>
        <div className="segmented">
          {FLASH_MS.map((ms) => (
            <label key={ms} className={value.flashMs === ms ? 'active' : undefined}>
              <input type="radio" name="flashMs" checked={value.flashMs === ms} onChange={() => onChange({ ...value, flashMs: ms })} />
              {ms} ms
            </label>
          ))}
        </div>
      </fieldset>
      <fieldset className="field" disabled={disabled}>
        <legend>Length</legend>
        <div className="segmented">
          {LENGTHS.map((l) => (
            <label key={l.reversals} className={value.reversals === l.reversals ? 'active' : undefined} title={`Ends after ${l.reversals} reversals`}>
              <input type="radio" name="reversals" checked={value.reversals === l.reversals} onChange={() => onChange({ ...value, reversals: l.reversals })} />
              {l.label} ({l.reversals})
            </label>
          ))}
        </div>
      </fieldset>
      <p className="muted small">
        A faint striped patch fades in and out at one of four spots; tap where it was, or press the matching arrow key. Length counts reversals, the times the
        staircase turns from fainter to stronger or back.
      </p>
    </div>
  );
}
