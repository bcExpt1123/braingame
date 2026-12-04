import type { SettingsFormProps } from '../../core/games/types';
import { ATTRIBUTE_SETS, CARD_COUNTS, SWITCH_AFTER, type HiddenRuleSettings } from './settings';

export function SettingsForm({ value, onChange, disabled }: SettingsFormProps<HiddenRuleSettings>) {
  return (
    <div className="form-grid">
      <label className="field">
        <span>Cards</span>
        <select value={value.cards} disabled={disabled} onChange={(e) => onChange({ ...value, cards: Number(e.target.value) })}>
          {CARD_COUNTS.map((n) => (
            <option key={n} value={n}>
              {n} cards
            </option>
          ))}
        </select>
      </label>
      <fieldset className="field" disabled={disabled}>
        <legend>Rule changes after about</legend>
        <div className="segmented">
          {SWITCH_AFTER.map((n) => (
            <label key={n} className={value.switchAfter === n ? 'active' : undefined}>
              <input type="radio" name="switchAfter" checked={value.switchAfter === n} onChange={() => onChange({ ...value, switchAfter: n })} />
              {n} right
            </label>
          ))}
        </div>
      </fieldset>
      <fieldset className="field" disabled={disabled}>
        <legend>Possible rules</legend>
        <div className="segmented">
          {ATTRIBUTE_SETS.map((a) => (
            <label key={a.id} className={value.attributes === a.id ? 'active' : undefined} title={a.hint}>
              <input type="radio" name="attributes" checked={value.attributes === a.id} onChange={() => onChange({ ...value, attributes: a.id })} />
              {a.label}
            </label>
          ))}
        </div>
      </fieldset>
      <p className="muted small">
        Put each card under one of the four key cards. You are only told right or wrong: work out whether the rule is color, shape
        {value.attributes === 3 ? ' or count' : ''}. After {value.switchAfter - 1}–{value.switchAfter + 1} right in a row it changes without warning. Tap a key card or press 1–4.
      </p>
    </div>
  );
}
