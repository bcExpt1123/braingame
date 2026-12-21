import type { SettingsFormProps } from '../../core/games/types';
import { ANSWER_MS, SWITCH_RATES, TRIAL_COUNTS, type CardShiftSettings } from './settings';

export function SettingsForm({ value, onChange, disabled }: SettingsFormProps<CardShiftSettings>) {
  return (
    <div className="form-grid">
      <fieldset className="field" disabled={disabled}>
        <legend>Cards</legend>
        <div className="segmented">
          {TRIAL_COUNTS.map((n) => (
            <label key={n} className={value.trials === n ? 'active' : undefined}>
              <input type="radio" name="trials" checked={value.trials === n} onChange={() => onChange({ ...value, trials: n })} />
              {n}
            </label>
          ))}
        </div>
      </fieldset>
      <fieldset className="field" disabled={disabled}>
        <legend>The cue changes</legend>
        <div className="segmented">
          {SWITCH_RATES.map((r) => (
            <label key={r.id} className={value.switchRate === r.id ? 'active' : undefined} title={`On ${Math.round(r.share * 100)}% of cards`}>
              <input type="radio" name="switchRate" checked={value.switchRate === r.id} onChange={() => onChange({ ...value, switchRate: r.id })} />
              {r.label}
            </label>
          ))}
        </div>
      </fieldset>
      <label className="check">
        <input type="checkbox" checked={value.reversals} disabled={disabled} onChange={(e) => onChange({ ...value, reversals: e.target.checked })} />
        Include reversals: on some cards, put it on the pile opposite the match
      </label>
      <p className="muted small">
        Put each card on the pile that matches it by the cue shown above it: shape, color or count. The cue changes on about {Math.round((SWITCH_RATES.find((r) => r.id === value.switchRate)?.share ?? 0) * 100)}% of cards
        {value.reversals ? '; a reversed cue (⇄, striped) means the opposite pile: 1 ↔ 4, 2 ↔ 3' : ''}. {ANSWER_MS / 1000} s per card. Tap a pile or press 1–4.
      </p>
    </div>
  );
}
