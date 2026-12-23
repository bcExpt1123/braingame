import type { SettingsFormProps } from '../../core/games/types';
import { OBJECT_COUNTS, ROUND_COUNTS, STUDY_PER_OBJECT, type WhereWasItSettings } from './settings';

export function SettingsForm({ value, onChange, disabled }: SettingsFormProps<WhereWasItSettings>) {
  return (
    <div className="form-grid">
      <fieldset className="field" disabled={disabled}>
        <legend>Objects{value.adaptive ? ' (first round)' : ''}</legend>
        <div className="segmented">
          {OBJECT_COUNTS.map((n) => (
            <label key={n} className={value.objects === n ? 'active' : undefined}>
              <input type="radio" name="objects" checked={value.objects === n} onChange={() => onChange({ ...value, objects: n })} />
              {n}
            </label>
          ))}
        </div>
      </fieldset>
      <fieldset className="field" disabled={disabled}>
        <legend>Placement</legend>
        <div className="segmented">
          <label className={value.layout === 'grid' ? 'active' : undefined}>
            <input type="radio" name="layout" checked={value.layout === 'grid'} onChange={() => onChange({ ...value, layout: 'grid' })} />
            Grid
          </label>
          <label className={value.layout === 'free' ? 'active' : undefined}>
            <input type="radio" name="layout" checked={value.layout === 'free'} onChange={() => onChange({ ...value, layout: 'free' })} />
            Free
          </label>
        </div>
      </fieldset>
      <fieldset className="field" disabled={disabled}>
        <legend>Study time per object</legend>
        <div className="segmented">
          {STUDY_PER_OBJECT.map((n) => (
            <label key={n} className={value.studyPerObject === n ? 'active' : undefined}>
              <input type="radio" name="studyPerObject" checked={value.studyPerObject === n} onChange={() => onChange({ ...value, studyPerObject: n })} />
              {n} s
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
      <fieldset className="field" disabled={disabled}>
        <legend>Options</legend>
        <label className="check">
          <input type="checkbox" checked={value.adaptive} onChange={(e) => onChange({ ...value, adaptive: e.target.checked })} />
          Adaptive count (one more object after a perfect round, one fewer after two or more misses)
        </label>
      </fieldset>
      <p className="muted small">
        {value.layout === 'grid' ? 'Objects sit in the squares of a 5 × 4 grid; each must go back to its own square.' : 'Objects sit anywhere on the board; the closer you put each one back, the more it scores.'} Drag objects, or tap one and then its spot. From the keyboard: 1–9 pick, arrows move, Enter places.
      </p>
    </div>
  );
}
