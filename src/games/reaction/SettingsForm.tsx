import type { SettingsFormProps } from '../../core/games/types';
import { CHOICE_COUNTS, CHOICE_KEYS, MODES, TRIAL_COUNTS, type ReactionSettings } from './settings';

export function SettingsForm({ value, onChange, disabled }: SettingsFormProps<ReactionSettings>) {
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
      <fieldset className="field" disabled={disabled || value.mode === 'simple'}>
        <legend>Lights (choice mode)</legend>
        <div className="segmented">
          {CHOICE_COUNTS.map((n) => (
            <label key={n} className={value.choices === n ? 'active' : undefined} title={`Keys ${CHOICE_KEYS[n].join(' ')}`}>
              <input type="radio" name="choices" checked={value.choices === n} onChange={() => onChange({ ...value, choices: n })} />
              {n}
            </label>
          ))}
        </div>
      </fieldset>
      <label className="field">
        <span>Trials</span>
        <select value={value.trials} disabled={disabled} onChange={(e) => onChange({ ...value, trials: Number(e.target.value) })}>
          {TRIAL_COUNTS.map((n) => (
            <option key={n} value={n}>
              {n} trials
            </option>
          ))}
        </select>
      </label>
      <p className="muted small">
        {value.mode === 'simple'
          ? 'One light. Press Space or J (or tap) the moment it comes on.'
          : `${value.choices} lights. Press ${CHOICE_KEYS[value.choices].join(' / ')} (or 1–${value.choices}, or tap) for the one that comes on.`}{' '}
        The wait is random, and pressing early is a false start.
      </p>
    </div>
  );
}
