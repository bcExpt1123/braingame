import type { SettingsFormProps } from '../../core/games/types';
import { LENGTHS, ROUND_COUNTS, SPEEDS, type SweepOrderSettings } from './settings';

export function SettingsForm({ value, onChange, disabled }: SettingsFormProps<SweepOrderSettings>) {
  return (
    <div className="form-grid">
      <fieldset className="field" disabled={disabled}>
        <legend>{value.adaptive ? 'Starting length' : 'Sequence length'}</legend>
        <div className="segmented">
          {LENGTHS.map((l) => (
            <label key={l} className={value.length === l ? 'active' : undefined}>
              <input type="radio" name="so-length" checked={value.length === l} onChange={() => onChange({ ...value, length: l })} />
              {l}
            </label>
          ))}
        </div>
      </fieldset>
      <fieldset className="field" disabled={disabled}>
        <legend>Speed</legend>
        <div className="segmented">
          {SPEEDS.map((s) => (
            <label key={s.id} className={value.speed === s.id ? 'active' : undefined}>
              <input type="radio" name="so-speed" checked={value.speed === s.id} onChange={() => onChange({ ...value, speed: s.id })} />
              {s.label} ({s.showMs / 1000} s each)
            </label>
          ))}
        </div>
      </fieldset>
      <fieldset className="field" disabled={disabled}>
        <legend>Length</legend>
        <div className="segmented">
          {[true, false].map((on) => (
            <label key={String(on)} className={value.adaptive === on ? 'active' : undefined}>
              <input type="radio" name="so-adaptive" checked={value.adaptive === on} onChange={() => onChange({ ...value, adaptive: on })} />
              {on ? 'Adaptive' : 'Fixed'}
            </label>
          ))}
        </div>
      </fieldset>
      <fieldset className="field" disabled={disabled}>
        <legend>Rounds</legend>
        <div className="segmented">
          {ROUND_COUNTS.map((c) => (
            <label key={c} className={value.rounds === c ? 'active' : undefined}>
              <input type="radio" name="so-rounds" checked={value.rounds === c} onChange={() => onChange({ ...value, rounds: c })} />
              {c}
            </label>
          ))}
        </div>
      </fieldset>
      <p className="muted small">
        Ring patterns (moving in or out, wide or narrow, in three colors) play one after another. Then tap them in the order you saw them.
        Adaptive length adds a pattern after a perfect round and takes one away when fewer than half are right.
      </p>
    </div>
  );
}
