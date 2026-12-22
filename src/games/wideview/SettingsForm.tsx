import type { SettingsFormProps } from '../../core/games/types';
import { FLASH_TIMES, MODES, TRIAL_COUNTS, type WideViewSettings } from './settings';

export function SettingsForm({ value, onChange, disabled }: SettingsFormProps<WideViewSettings>) {
  return (
    <div className="form-grid">
      <fieldset className="field" disabled={disabled}>
        <legend>Flash time</legend>
        <div className="segmented">
          {MODES.map((m) => (
            <label key={m} className={value.mode === m ? 'active' : undefined}>
              <input type="radio" name="wv-mode" checked={value.mode === m} onChange={() => onChange({ ...value, mode: m })} />
              {m === 'adaptive' ? 'Adaptive' : 'Fixed'}
            </label>
          ))}
        </div>
      </fieldset>
      <fieldset className="field" disabled={disabled}>
        <legend>{value.mode === 'adaptive' ? 'Start at' : 'Every flash'}</legend>
        <div className="segmented">
          {FLASH_TIMES.map((ms) => (
            <label key={ms} className={value.flashMs === ms ? 'active' : undefined}>
              <input type="radio" name="wv-flash" checked={value.flashMs === ms} onChange={() => onChange({ ...value, flashMs: ms })} />
              {ms} ms
            </label>
          ))}
        </div>
      </fieldset>
      <fieldset className="field" disabled={disabled}>
        <legend>Distractors</legend>
        <div className="segmented">
          {[false, true].map((d) => (
            <label key={String(d)} className={value.distractors === d ? 'active' : undefined}>
              <input type="radio" name="wv-distractors" checked={value.distractors === d} onChange={() => onChange({ ...value, distractors: d })} />
              {d ? 'On' : 'Off'}
            </label>
          ))}
        </div>
        <small className="muted">On: 23 triangles flash around the star</small>
      </fieldset>
      <fieldset className="field" disabled={disabled}>
        <legend>Trials</legend>
        <div className="segmented">
          {TRIAL_COUNTS.map((t) => (
            <label key={t} className={value.trials === t ? 'active' : undefined}>
              <input type="radio" name="wv-trials" checked={value.trials === t} onChange={() => onChange({ ...value, trials: t })} />
              {t}
            </label>
          ))}
        </div>
      </fieldset>
      <p className="muted small">
        Look at the dot. A symbol flashes in the middle and a star near the edge. Say which symbol it was, then where the star was.
      </p>
    </div>
  );
}
