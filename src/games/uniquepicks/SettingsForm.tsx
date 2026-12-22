import type { SettingsFormProps } from '../../core/games/types';
import { maxTray } from './engine';
import { GROWTH, growthText, ROUND_COUNTS, START_COUNTS, type UniquePicksSettings } from './settings';

export function SettingsForm({ value, onChange, disabled }: SettingsFormProps<UniquePicksSettings>) {
  const seg = (key: keyof UniquePicksSettings, label: string, options: readonly number[], text: (n: number) => string) => (
    <fieldset className="field" disabled={disabled}>
      <legend>{label}</legend>
      <div className="segmented">
        {options.map((o) => (
          <label key={o} className={value[key] === o ? 'active' : undefined}>
            <input type="radio" name={`up-${key}`} checked={value[key] === o} onChange={() => onChange({ ...value, [key]: o })} />
            {text(o)}
          </label>
        ))}
      </div>
    </fieldset>
  );
  return (
    <div className="form-grid">
      {seg('start', 'Starting items', START_COUNTS, String)}
      {seg('growEvery', 'New item', GROWTH, (n) => (n === 0 ? 'Never' : `Every ${n} picks`))}
      {seg('rounds', 'Rounds', ROUND_COUNTS, String)}
      <p className="muted small">
        Tap a different item each turn; the tray reshuffles after every pick. A repeat ends the round. Clear a round by picking all{' '}
        {maxTray(value)} items ({growthText(value.growEvery)}).
      </p>
    </div>
  );
}
