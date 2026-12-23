import type { SettingsFormProps } from '../../core/games/types';
import { PAIR_COUNTS, STUDY_TIMES, type WordPairsSettings } from './settings';

export function SettingsForm({ value, onChange, disabled }: SettingsFormProps<WordPairsSettings>) {
  return (
    <div className="form-grid">
      <fieldset className="field" disabled={disabled}>
        <legend>Pairs</legend>
        <div className="segmented">
          {PAIR_COUNTS.map((n) => (
            <label key={n} className={value.pairs === n ? 'active' : undefined}>
              <input type="radio" name="pairs" checked={value.pairs === n} onChange={() => onChange({ ...value, pairs: n })} />
              {n}
            </label>
          ))}
        </div>
      </fieldset>
      <fieldset className="field" disabled={disabled}>
        <legend>Study time per pair</legend>
        <div className="segmented">
          {STUDY_TIMES.map((n) => (
            <label key={n} className={value.studyS === n ? 'active' : undefined}>
              <input type="radio" name="studyS" checked={value.studyS === n} onChange={() => onChange({ ...value, studyS: n })} />
              {n} s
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
        <legend>Test direction</legend>
        <div className="segmented">
          <label className={value.direction === 'forward' ? 'active' : undefined}>
            <input type="radio" name="direction" checked={value.direction === 'forward'} onChange={() => onChange({ ...value, direction: 'forward' })} />
            Forward
          </label>
          <label className={value.direction === 'both' ? 'active' : undefined}>
            <input type="radio" name="direction" checked={value.direction === 'both'} onChange={() => onChange({ ...value, direction: 'both' })} />
            Both ways
          </label>
        </div>
      </fieldset>
      <p className="muted small">
        Pairs are made of unrelated everyday words (never two foods or two animals). {value.answer === 'pick' ? 'The wrong options are partners from other pairs.' : 'One wrong letter is forgiven in words of five letters or more.'}{' '}
        {value.direction === 'both' ? 'Each pair is asked both ways.' : 'You see the first word and find the second.'}
      </p>
    </div>
  );
}
