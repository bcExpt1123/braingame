import type { SettingsFormProps } from '../../core/games/types';
import { DIFFICULTIES } from './passages';
import { CHUNKS, DIFFICULTY_LABELS, PASSAGE_COUNTS, START_SPEEDS, chunkLabel, type WordStreamSettings } from './settings';

const DIFFICULTY_HELP = {
  easy: 'Easy: short everyday stories of about 80 words.',
  medium: 'Medium: stories of about 120 words with more detail to keep.',
  hard: 'Hard: explanations of about 160 words, with longer words and sentences.',
} as const;

export function SettingsForm({ value, onChange, disabled }: SettingsFormProps<WordStreamSettings>) {
  return (
    <div className="form-grid">
      <fieldset className="field" disabled={disabled}>
        <legend>Starting speed (words per minute)</legend>
        <div className="segmented">
          {START_SPEEDS.map((n) => (
            <label key={n} className={value.startWpm === n ? 'active' : undefined}>
              <input type="radio" name="startWpm" checked={value.startWpm === n} onChange={() => onChange({ ...value, startWpm: n })} />
              {n}
            </label>
          ))}
        </div>
      </fieldset>
      <fieldset className="field" disabled={disabled}>
        <legend>Words at a time</legend>
        <div className="segmented">
          {CHUNKS.map((n) => (
            <label key={n} className={value.chunk === n ? 'active' : undefined}>
              <input type="radio" name="chunk" checked={value.chunk === n} onChange={() => onChange({ ...value, chunk: n })} />
              {chunkLabel(n)}
            </label>
          ))}
        </div>
      </fieldset>
      <fieldset className="field" disabled={disabled}>
        <legend>Passages per game</legend>
        <div className="segmented">
          {PASSAGE_COUNTS.map((n) => (
            <label key={n} className={value.passages === n ? 'active' : undefined}>
              <input type="radio" name="passages" checked={value.passages === n} onChange={() => onChange({ ...value, passages: n })} />
              {n}
            </label>
          ))}
        </div>
      </fieldset>
      <fieldset className="field" disabled={disabled}>
        <legend>Difficulty</legend>
        <div className="segmented">
          {DIFFICULTIES.map((d) => (
            <label key={d} className={value.difficulty === d ? 'active' : undefined}>
              <input type="radio" name="difficulty" checked={value.difficulty === d} onChange={() => onChange({ ...value, difficulty: d })} />
              {DIFFICULTY_LABELS[d]}
            </label>
          ))}
        </div>
      </fieldset>
      <fieldset className="field" disabled={disabled}>
        <legend>Options</legend>
        <label className="check">
          <input type="checkbox" checked={value.adaptive} onChange={(e) => onChange({ ...value, adaptive: e.target.checked })} />
          Adaptive speed (faster after a perfect passage, slower after two or more wrong)
        </label>
      </fieldset>
      <p className="muted small">
        {DIFFICULTY_HELP[value.difficulty]} Groups of words never run across a comma or a full stop. Three questions per passage.
      </p>
    </div>
  );
}
