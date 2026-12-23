import type { SettingsFormProps } from '../../core/games/types';
import { AFFIX_SETS, PREFIXES, SUFFIXES } from './affixes';
import { ROOT_COUNTS, TIMES, type RootBuilderSettings } from './settings';

export function SettingsForm({ value, onChange, disabled }: SettingsFormProps<RootBuilderSettings>) {
  return (
    <div className="form-grid">
      <fieldset className="field" disabled={disabled}>
        <legend>Roots per game</legend>
        <div className="segmented">
          {ROOT_COUNTS.map((n) => (
            <label key={n} className={value.roots === n ? 'active' : undefined}>
              <input type="radio" name="rb-roots" checked={value.roots === n} onChange={() => onChange({ ...value, roots: n })} />
              {n}
            </label>
          ))}
        </div>
      </fieldset>
      <fieldset className="field" disabled={disabled}>
        <legend>Time per root</legend>
        <div className="segmented">
          {TIMES.map((t) => (
            <label key={t} className={value.secondsPerRoot === t ? 'active' : undefined}>
              <input type="radio" name="rb-time" checked={value.secondsPerRoot === t} onChange={() => onChange({ ...value, secondsPerRoot: t })} />
              {t} s
            </label>
          ))}
        </div>
      </fieldset>
      <fieldset className="field" disabled={disabled}>
        <legend>Affixes</legend>
        <div className="segmented">
          {AFFIX_SETS.map((a) => (
            <label key={a} className={value.affixes === a ? 'active' : undefined}>
              <input type="radio" name="rb-affixes" checked={value.affixes === a} onChange={() => onChange({ ...value, affixes: a })} />
              {a[0].toUpperCase() + a.slice(1)}
            </label>
          ))}
        </div>
        <small className="muted">
          {PREFIXES[value.affixes].map((p) => `${p}-`).join(' ')} · {SUFFIXES[value.affixes].map((s) => `-${s}`).join(' ')}
        </small>
      </fieldset>
      <p className="muted small">Combine the root with prefixes and suffixes to build as many real words as you can. Type them, or tap the affix chips.</p>
    </div>
  );
}
