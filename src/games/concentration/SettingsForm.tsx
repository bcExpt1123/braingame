import type { SettingsFormProps } from '../../core/games/types';
import { CONTENT_LABELS, CONTENT_TYPES, MODE_HINTS, MODE_LABELS, MODES, MAX_SIZE, MIN_SIZE, pairCount, type ConcentrationSettings } from './settings';

export function SettingsForm({ value, onChange, disabled }: SettingsFormProps<ConcentrationSettings>) {
  const sizes = Array.from({ length: MAX_SIZE - MIN_SIZE + 1 }, (_, i) => MIN_SIZE + i);
  return (
    <div className="form-grid">
      <fieldset className="field" disabled={disabled}>
        <legend>Mode</legend>
        <div className="segmented">
          {MODES.map((m) => (
            <label key={m} className={value.mode === m ? 'active' : undefined}>
              <input type="radio" name="mode" checked={value.mode === m} onChange={() => onChange({ ...value, mode: m })} />
              {MODE_LABELS[m]}
            </label>
          ))}
        </div>
        <span className="muted small">{MODE_HINTS[value.mode]}</span>
      </fieldset>
      <label className="field">
        <span>Board size</span>
        <select
          value={value.size}
          disabled={disabled}
          onChange={(e) => onChange({ ...value, size: Number(e.target.value) })}
        >
          {sizes.map((n) => (
            <option key={n} value={n}>
              {n}×{n} — {pairCount(n)} pairs{n % 2 ? ' (+1 blank)' : ''}
            </option>
          ))}
        </select>
      </label>
      <fieldset className="field" disabled={disabled}>
        <legend>Content</legend>
        <div className="segmented">
          {CONTENT_TYPES.map((t) => (
            <label key={t} className={value.contentType === t ? 'active' : undefined}>
              <input
                type="radio"
                name="contentType"
                value={t}
                checked={value.contentType === t}
                onChange={() => onChange({ ...value, contentType: t })}
              />
              {CONTENT_LABELS[t]}
            </label>
          ))}
        </div>
      </fieldset>
      <label className="field">
        <span>Wrong pair visible for: {(value.mismatchDelayMs / 1000).toFixed(1)} s</span>
        <input
          type="range"
          min={200}
          max={3000}
          step={100}
          value={value.mismatchDelayMs}
          disabled={disabled}
          onChange={(e) => onChange({ ...value, mismatchDelayMs: Number(e.target.value) })}
        />
      </label>
    </div>
  );
}
