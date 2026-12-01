import type { SettingsFormProps } from '../../core/games/types';
import { BLOCK_COUNTS, MAX_START_N, MIN_N, PACES, STIMULI, type NBackSettings } from './settings';

export function SettingsForm({ value, onChange, disabled }: SettingsFormProps<NBackSettings>) {
  const levels = Array.from({ length: MAX_START_N - MIN_N + 1 }, (_, i) => MIN_N + i);
  return (
    <div className="form-grid">
      <fieldset className="field" disabled={disabled}>
        <legend>{value.adaptive ? 'Start at' : 'Level'}</legend>
        <div className="segmented">
          {levels.map((n) => (
            <label key={n} className={value.startN === n ? 'active' : undefined}>
              <input type="radio" name="startN" checked={value.startN === n} onChange={() => onChange({ ...value, startN: n })} />
              {n}-back
            </label>
          ))}
        </div>
      </fieldset>
      <label className="field">
        <span>Blocks</span>
        <select value={value.blocks} disabled={disabled} onChange={(e) => onChange({ ...value, blocks: Number(e.target.value) })}>
          {BLOCK_COUNTS.map((n) => (
            <option key={n} value={n}>
              {n} blocks
            </option>
          ))}
        </select>
      </label>
      <fieldset className="field" disabled={disabled}>
        <legend>Items</legend>
        <div className="segmented">
          {STIMULI.map((s) => (
            <label key={s.id} className={value.stimulus === s.id ? 'active' : undefined} title={s.hint}>
              <input type="radio" name="stimulus" checked={value.stimulus === s.id} onChange={() => onChange({ ...value, stimulus: s.id })} />
              {s.label}
            </label>
          ))}
        </div>
      </fieldset>
      <fieldset className="field" disabled={disabled}>
        <legend>Pace</legend>
        <div className="segmented">
          {PACES.map((p) => (
            <label key={p.id} className={value.pace === p.id ? 'active' : undefined} title={`A new item every ${p.intervalMs / 1000} s`}>
              <input type="radio" name="pace" checked={value.pace === p.id} onChange={() => onChange({ ...value, pace: p.id })} />
              {p.label}
            </label>
          ))}
        </div>
      </fieldset>
      <label className="check">
        <input type="checkbox" checked={value.adaptive} disabled={disabled} onChange={(e) => onChange({ ...value, adaptive: e.target.checked })} />
        Adaptive: N goes up or down after each block
      </label>
      <p className="muted small">
        Press Match (Space, M or J) when the item is the same as the one N steps back. Each block has 20 + N items, 6 of them matches.
      </p>
    </div>
  );
}
