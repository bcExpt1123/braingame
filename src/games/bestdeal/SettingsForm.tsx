import type { SettingsFormProps } from '../../core/games/types';
import { CLOSENESS, GROUP_COUNTS, ITEM_COUNTS, KINDS, ROUNDS, type BestDealSettings } from './settings';

export function SettingsForm({ value, onChange, disabled }: SettingsFormProps<BestDealSettings>) {
  return (
    <div className="form-grid">
      <fieldset className="field" disabled={disabled}>
        <legend>Show</legend>
        <div className="segmented">
          {KINDS.map((k) => (
            <label key={k.id} className={value.kind === k.id ? 'active' : undefined} title={k.hint}>
              <input type="radio" name="kind" checked={value.kind === k.id} onChange={() => onChange({ ...value, kind: k.id })} />
              {k.label}
            </label>
          ))}
        </div>
      </fieldset>
      <fieldset className="field" disabled={disabled}>
        <legend>How close the values are</legend>
        <div className="segmented">
          {CLOSENESS.map((c) => (
            <label key={c.id} className={value.closeness === c.id ? 'active' : undefined} title={c.hint}>
              <input type="radio" name="closeness" checked={value.closeness === c.id} onChange={() => onChange({ ...value, closeness: c.id })} />
              {c.label}
            </label>
          ))}
        </div>
      </fieldset>
      <div className="field-row">
        <label className="field">
          <span>Groups</span>
          <select value={value.groups} disabled={disabled} onChange={(e) => onChange({ ...value, groups: Number(e.target.value) })}>
            {GROUP_COUNTS.map((g) => (
              <option key={g} value={g}>
                {g}
              </option>
            ))}
          </select>
        </label>
        <label className="field">
          <span>Items per group</span>
          <select value={value.items} disabled={disabled} onChange={(e) => onChange({ ...value, items: Number(e.target.value) })}>
            {ITEM_COUNTS.map((n) => (
              <option key={n} value={n}>
                {n}
              </option>
            ))}
          </select>
        </label>
        <label className="field">
          <span>Rounds</span>
          <select value={value.rounds} disabled={disabled} onChange={(e) => onChange({ ...value, rounds: Number(e.target.value) })}>
            {ROUNDS.map((r) => (
              <option key={r} value={r}>
                {r}
              </option>
            ))}
          </select>
        </label>
      </div>
      <p className="muted small">
        {CLOSENESS.find((c) => c.id === value.closeness)?.hint}. Tap the group worth the most, or press 1–{value.groups}
        {value.groups === 2 ? ' or ← / →' : ' or ← ↓ →'}.
      </p>
    </div>
  );
}
