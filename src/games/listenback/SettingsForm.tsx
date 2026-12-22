import type { SettingsFormProps } from '../../core/games/types';
import { WORDS } from './engine';
import { BLOCK_COUNTS, MAX_START_N, MIN_N, PACES, type ListenBackSettings } from './settings';
import { hasSpeechApi } from './speech';

export function SettingsForm({ value, onChange, disabled }: SettingsFormProps<ListenBackSettings>) {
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
        <legend>Pace</legend>
        <div className="segmented">
          {PACES.map((p) => (
            <label key={p.id} className={value.pace === p.id ? 'active' : undefined} title={`A new card every ${p.intervalMs / 1000} s`}>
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
        Turn your sound on. The cards ({WORDS.join(', ')}) are spoken, never shown. Press Match (Space, M or J) when a card is the same as
        the one N steps back. Each block has 20 + N cards, 6 of them matches.
      </p>
      {!hasSpeechApi() && <p className="lb-warn small">This browser can't speak text, so Listen Back can't be played here. Try another browser.</p>}
    </div>
  );
}
