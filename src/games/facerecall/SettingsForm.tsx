import type { SettingsFormProps } from '../../core/games/types';
import { DELAYS, LINEUP_SIZES, ROUND_COUNTS, SIMILARITIES, similarityOf, STUDY_MS, type FaceRecallSettings } from './settings';

export function SettingsForm({ value, onChange, disabled }: SettingsFormProps<FaceRecallSettings>) {
  const changed = similarityOf(value.similarity).changed;
  return (
    <div className="form-grid">
      <fieldset className="field" disabled={disabled}>
        <legend>Lineup size</legend>
        <div className="segmented">
          {LINEUP_SIZES.map((n) => (
            <label key={n} className={value.lineup === n ? 'active' : undefined}>
              <input type="radio" name="lineup" checked={value.lineup === n} onChange={() => onChange({ ...value, lineup: n })} />
              {n} faces
            </label>
          ))}
        </div>
      </fieldset>
      <fieldset className="field" disabled={disabled}>
        <legend>Wait before the lineup</legend>
        <div className="segmented">
          {DELAYS.map((d) => (
            <label key={d} className={value.delayMs === d ? 'active' : undefined}>
              <input type="radio" name="delayMs" checked={value.delayMs === d} onChange={() => onChange({ ...value, delayMs: d })} />
              {d / 1000} s
            </label>
          ))}
        </div>
      </fieldset>
      <fieldset className="field" disabled={disabled}>
        <legend>Similarity</legend>
        <div className="segmented">
          {SIMILARITIES.map((s) => (
            <label key={s.id} className={value.similarity === s.id ? 'active' : undefined}>
              <input type="radio" name="similarity" checked={value.similarity === s.id} onChange={() => onChange({ ...value, similarity: s.id })} />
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
      <p className="muted small">
        A face shows for {STUDY_MS / 1000} s, then after a {value.delayMs / 1000} s wait pick it out of {value.lineup}. Every other face differs from it in{' '}
        {changed === 1 ? 'just one feature' : `${changed} features`} (hair, eyes, nose, mouth…).
      </p>
    </div>
  );
}
