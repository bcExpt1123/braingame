import type { SettingsFormProps } from '../../core/games/types';
import { MAX_START_FISH, MIN_FISH, ROUND_COUNTS, SPEEDS, type FishFeedSettings } from './settings';

const range = (a: number, b: number) => Array.from({ length: b - a + 1 }, (_, i) => a + i);

export function SettingsForm({ value, onChange, disabled }: SettingsFormProps<FishFeedSettings>) {
  return (
    <div className="form-grid">
      <fieldset className="field" disabled={disabled}>
        <legend>Starting fish</legend>
        <div className="segmented">
          {range(MIN_FISH, MAX_START_FISH).map((n) => (
            <label key={n} className={value.startFish === n ? 'active' : undefined}>
              <input type="radio" name="startFish" checked={value.startFish === n} onChange={() => onChange({ ...value, startFish: n })} />
              {n}
            </label>
          ))}
        </div>
      </fieldset>
      <fieldset className="field" disabled={disabled}>
        <legend>Swim speed</legend>
        <div className="segmented">
          {SPEEDS.map((s) => (
            <label key={s.id} className={value.speed === s.id ? 'active' : undefined}>
              <input type="radio" name="speed" checked={value.speed === s.id} onChange={() => onChange({ ...value, speed: s.id })} />
              {s.label}
            </label>
          ))}
        </div>
      </fieldset>
      <fieldset className="field" disabled={disabled}>
        <legend>Rounds</legend>
        <div className="segmented">
          {ROUND_COUNTS.map((n) => (
            <label key={n} className={value.rounds === n ? 'active' : undefined}>
              <input type="radio" name="rounds" checked={value.rounds === n} onChange={() => onChange({ ...value, rounds: n })} />
              {n}
            </label>
          ))}
        </div>
      </fieldset>
      <label className="check">
        <input type="checkbox" checked={value.adaptive} disabled={disabled} onChange={(e) => onChange({ ...value, adaptive: e.target.checked })} />
        Adaptive: a clean round adds a fish, 2+ double feeds take one away
      </label>
      <p className="muted small">
        Tap every fish once to feed it. Fed fish look just like hungry ones, so keep track of who has eaten. Feeding a fish twice is a mistake.
        {value.adaptive ? '' : ' Every round adds a fish.'}
      </p>
    </div>
  );
}
