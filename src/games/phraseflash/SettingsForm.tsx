import type { SettingsFormProps } from '../../core/games/types';
import { ANSWER_MODES, FLASH_OPTIONS, flashLabel, START_LENGTHS, TRIAL_COUNTS, type PhraseFlashSettings } from './settings';

export function SettingsForm({ value, onChange, disabled }: SettingsFormProps<PhraseFlashSettings>) {
  return (
    <div className="form-grid">
      <fieldset className="field" disabled={disabled}>
        <legend>Answer</legend>
        <div className="segmented">
          {ANSWER_MODES.map((m) => (
            <label key={m.id} className={value.answer === m.id ? 'active' : undefined}>
              <input type="radio" name="answer" checked={value.answer === m.id} onChange={() => onChange({ ...value, answer: m.id })} />
              {m.label}
            </label>
          ))}
        </div>
      </fieldset>
      <fieldset className="field" disabled={disabled}>
        <legend>Starting length (words)</legend>
        <div className="segmented">
          {START_LENGTHS.map((n) => (
            <label key={n} className={value.startLength === n ? 'active' : undefined}>
              <input type="radio" name="startLength" checked={value.startLength === n} onChange={() => onChange({ ...value, startLength: n })} />
              {n}
            </label>
          ))}
        </div>
      </fieldset>
      <fieldset className="field" disabled={disabled}>
        <legend>Flash time</legend>
        <div className="segmented">
          {FLASH_OPTIONS.map((ms) => (
            <label key={ms} className={value.flashMs === ms ? 'active' : undefined}>
              <input type="radio" name="flashMs" checked={value.flashMs === ms} onChange={() => onChange({ ...value, flashMs: ms })} />
              {flashLabel(ms)}
            </label>
          ))}
        </div>
      </fieldset>
      <fieldset className="field" disabled={disabled}>
        <legend>Trials</legend>
        <div className="segmented">
          {TRIAL_COUNTS.map((n) => (
            <label key={n} className={value.trials === n ? 'active' : undefined}>
              <input type="radio" name="trials" checked={value.trials === n} onChange={() => onChange({ ...value, trials: n })} />
              {n}
            </label>
          ))}
        </div>
      </fieldset>
      <p className="muted small">
        Two right in a row add a word (up to 8); a wrong answer takes one away.{' '}
        {value.flashMs === 0 ? 'Adaptive flash starts at 500 ms, gets shorter after each right answer and longer after a wrong one.' : `Every phrase shows for ${value.flashMs} ms.`}{' '}
        {value.answer === 'pick' ? 'The wrong choices differ by one word or a few letters.' : 'Case and punctuation don’t matter when typing.'}
      </p>
    </div>
  );
}
