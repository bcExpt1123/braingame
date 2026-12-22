import type { SettingsFormProps } from '../../core/games/types';
import { PASSAGE_LENGTHS } from './passages';
import { GUIDES, LENGTH_LABELS, PASSAGES_PER_GAME, START_SPEEDS, type PacerSettings } from './settings';

const GUIDE_HELP = {
  highlight: 'A soft band moves along the lines at the set speed and marks the word you should be on.',
  fade: 'Words fade out as the pacer passes them, so there is nothing to look back at.',
  free: 'No guide: read at your own pace and press Done. This measures your normal reading speed as a baseline.',
} as const;

export function SettingsForm({ value, onChange, disabled }: SettingsFormProps<PacerSettings>) {
  const guided = value.guide !== 'free';
  return (
    <div className="form-grid">
      <fieldset className="field" disabled={disabled}>
        <legend>Guide</legend>
        <div className="segmented">
          {GUIDES.map((g) => (
            <label key={g.id} className={value.guide === g.id ? 'active' : undefined}>
              <input type="radio" name="guide" checked={value.guide === g.id} onChange={() => onChange({ ...value, guide: g.id })} />
              {g.label}
            </label>
          ))}
        </div>
      </fieldset>
      <fieldset className="field" disabled={disabled || !guided}>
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
        <legend>Passage length</legend>
        <div className="segmented">
          {PASSAGE_LENGTHS.map((l) => (
            <label key={l} className={value.length === l ? 'active' : undefined}>
              <input type="radio" name="length" checked={value.length === l} onChange={() => onChange({ ...value, length: l })} />
              {LENGTH_LABELS[l]}
            </label>
          ))}
        </div>
      </fieldset>
      <fieldset className="field" disabled={disabled || !guided}>
        <legend>Options</legend>
        <label className="check">
          <input type="checkbox" checked={value.adaptive} onChange={(e) => onChange({ ...value, adaptive: e.target.checked })} />
          Adaptive speed (faster after a perfect passage, slower after two or more wrong)
        </label>
      </fieldset>
      <p className="muted small">
        {GUIDE_HELP[value.guide]} {PASSAGES_PER_GAME} passages of about {value.length === 'short' ? 100 : value.length === 'medium' ? 180 : 280} words, three questions
        each.
      </p>
    </div>
  );
}
