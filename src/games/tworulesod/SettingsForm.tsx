import type { SettingsFormProps } from '../../core/games/types';
import { QUADRANTS, RULES } from './engine';
import { DURATIONS, type TwoRulesOverdriveSettings } from './settings';

const NAMES = { tl: 'Top left', tr: 'Top right', bl: 'Bottom left', br: 'Bottom right' } as const;

export function SettingsForm({ value, onChange, disabled }: SettingsFormProps<TwoRulesOverdriveSettings>) {
  return (
    <div className="form-grid">
      <label className="field">
        <span>Time</span>
        <select value={value.durationSec} disabled={disabled} onChange={(e) => onChange({ ...value, durationSec: Number(e.target.value) })}>
          {DURATIONS.map((d) => (
            <option key={d} value={d}>
              {d} seconds
            </option>
          ))}
        </select>
      </label>
      <fieldset className="field" disabled={disabled}>
        <legend>Rules while playing</legend>
        <div className="segmented">
          {[true, false].map((show) => (
            <label key={String(show)} className={value.showRules === show ? 'active' : undefined}>
              <input type="radio" name="showRules" checked={value.showRules === show} onChange={() => onChange({ ...value, showRules: show })} />
              {show ? 'Shown' : 'Hidden (×1.25)'}
            </label>
          ))}
        </div>
      </fieldset>
      <p className="muted small">
        A card with a letter and a number lands in one of four corners. Answer that corner’s question: {QUADRANTS.map((q) => `${NAMES[q].toLowerCase()}: ${RULES[q].question.toLowerCase()}`).join('; ')}. ← No, → Yes; 3 s per card.
        {value.showRules ? '' : ' With rules hidden, the questions only show before the start and while paused.'}
      </p>
    </div>
  );
}
