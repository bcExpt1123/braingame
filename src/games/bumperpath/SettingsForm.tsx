import type { SettingsFormProps } from '../../core/games/types';
import { BUMPER_COUNTS, PREVIEWS, ROUND_COUNTS, SIZES, type BumperPathSettings } from './settings';

function Segmented<T extends number>({ legend, name, options, value, label, onPick, disabled }: { legend: string; name: string; options: readonly T[]; value: T; label: (v: T) => string; onPick: (v: T) => void; disabled: boolean }) {
  return (
    <fieldset className="field" disabled={disabled}>
      <legend>{legend}</legend>
      <div className="segmented">
        {options.map((o) => (
          <label key={o} className={value === o ? 'active' : undefined}>
            <input type="radio" name={name} checked={value === o} onChange={() => onPick(o)} />
            {label(o)}
          </label>
        ))}
      </div>
    </fieldset>
  );
}

export function SettingsForm({ value, onChange, disabled }: SettingsFormProps<BumperPathSettings>) {
  return (
    <div className="form-grid">
      <Segmented legend="Board" name="size" options={SIZES} value={value.size} label={(n) => `${n}×${n}`} onPick={(size) => onChange({ ...value, size })} disabled={disabled} />
      <Segmented legend="Bumpers" name="bumpers" options={BUMPER_COUNTS} value={value.bumpers} label={String} onPick={(bumpers) => onChange({ ...value, bumpers })} disabled={disabled} />
      <Segmented
        legend="Look time"
        name="previewMs"
        options={PREVIEWS.map((p) => p.ms)}
        value={value.previewMs}
        label={(ms) => PREVIEWS.find((p) => p.ms === ms)!.label}
        onPick={(previewMs) => onChange({ ...value, previewMs })}
        disabled={disabled}
      />
      <Segmented legend="Rounds" name="rounds" options={ROUND_COUNTS} value={value.rounds} label={String} onPick={(rounds) => onChange({ ...value, rounds })} disabled={disabled} />
      <p className="muted small">
        The bumpers show, then hide. A ball is launched from one gate: picture it bouncing off the hidden bumpers (each turns it 90°) and tap the gate where it
        leaves. The real path is drawn after each answer.
      </p>
    </div>
  );
}
