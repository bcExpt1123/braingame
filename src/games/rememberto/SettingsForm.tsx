import type { SettingsFormProps } from '../../core/games/types';
import { CARD_SPEEDS, REMINDER_COUNTS, REMINDER_TYPES, ROUND_MINUTES, type RememberToSettings } from './settings';

const cap = (s: string) => s[0].toUpperCase() + s.slice(1);

function Seg<T extends string | number>({ legend, name, options, value, label, onPick, disabled }: { legend: string; name: string; options: readonly T[]; value: T; label: (v: T) => string; onPick: (v: T) => void; disabled: boolean }) {
  return (
    <fieldset className="field" disabled={disabled}>
      <legend>{legend}</legend>
      <div className="segmented">
        {options.map((o) => (
          <label key={String(o)} className={value === o ? 'active' : undefined}>
            <input type="radio" name={name} checked={value === o} onChange={() => onPick(o)} />
            {label(o)}
          </label>
        ))}
      </div>
    </fieldset>
  );
}

export function SettingsForm({ value, onChange, disabled }: SettingsFormProps<RememberToSettings>) {
  return (
    <div className="form-grid">
      <Seg legend="Reminders" name="reminders" options={REMINDER_COUNTS} value={value.reminders} label={String} onPick={(reminders) => onChange({ ...value, reminders })} disabled={disabled} />
      <Seg legend="Reminder type" name="type" options={REMINDER_TYPES} value={value.type} label={cap} onPick={(type) => onChange({ ...value, type })} disabled={disabled} />
      <Seg legend="Round length" name="minutes" options={ROUND_MINUTES} value={value.minutes} label={(m) => `${m} min`} onPick={(minutes) => onChange({ ...value, minutes })} disabled={disabled} />
      <Seg legend="Card speed" name="speed" options={CARD_SPEEDS} value={value.speed} label={cap} onPick={(speed) => onChange({ ...value, speed })} disabled={disabled} />
      <p className="muted small">
        Card reminders: “when you see the boat, press W” (it comes up twice). Time reminders: “at 1:30 on the clock, press E”. You see the reminders before the round, then nothing reminds you; the clock can be opened any time and each look is logged.
      </p>
    </div>
  );
}
