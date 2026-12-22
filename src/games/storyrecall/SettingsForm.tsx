import type { SettingsFormProps } from '../../core/games/types';
import { DELAYS, LENGTH_LABELS, QUESTIONS_FOR, STORY_COUNTS, delayLabel, type StoryRecallSettings } from './settings';
import { LENGTHS } from './stories';

export function SettingsForm({ value, onChange, disabled }: SettingsFormProps<StoryRecallSettings>) {
  return (
    <div className="form-grid">
      <fieldset className="field" disabled={disabled}>
        <legend>Story length</legend>
        <div className="segmented">
          {LENGTHS.map((l) => (
            <label key={l} className={value.length === l ? 'active' : undefined}>
              <input type="radio" name="length" checked={value.length === l} onChange={() => onChange({ ...value, length: l })} />
              {LENGTH_LABELS[l]} ({QUESTIONS_FOR[l]} questions)
            </label>
          ))}
        </div>
      </fieldset>
      <fieldset className="field" disabled={disabled}>
        <legend>Delay before the questions</legend>
        <div className="segmented">
          {DELAYS.map((d) => (
            <label key={d} className={value.delayS === d ? 'active' : undefined}>
              <input type="radio" name="delayS" checked={value.delayS === d} onChange={() => onChange({ ...value, delayS: d })} />
              {d ? `${d} s` : 'None'}
            </label>
          ))}
        </div>
      </fieldset>
      <fieldset className="field" disabled={disabled}>
        <legend>Answer</legend>
        <div className="segmented">
          <label className={value.answer === 'pick' ? 'active' : undefined}>
            <input type="radio" name="answer" checked={value.answer === 'pick'} onChange={() => onChange({ ...value, answer: 'pick' })} />
            Pick from 4
          </label>
          <label className={value.answer === 'type' ? 'active' : undefined}>
            <input type="radio" name="answer" checked={value.answer === 'type'} onChange={() => onChange({ ...value, answer: 'type' })} />
            Type it
          </label>
        </div>
      </fieldset>
      <fieldset className="field" disabled={disabled}>
        <legend>Stories per game</legend>
        <div className="segmented">
          {STORY_COUNTS.map((n) => (
            <label key={n} className={value.stories === n ? 'active' : undefined}>
              <input type="radio" name="stories" checked={value.stories === n} onChange={() => onChange({ ...value, stories: n })} />
              {n}
            </label>
          ))}
        </div>
      </fieldset>
      <p className="muted small">
        Stories are built from templates with fresh names, places, times and numbers every game. {value.delayS ? `The ${delayLabel(value.delayS)} is filled with easy sums so you can’t rehearse.` : 'The questions start right after reading.'}
      </p>
    </div>
  );
}
