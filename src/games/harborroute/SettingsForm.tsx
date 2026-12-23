import type { SettingsFormProps } from '../../core/games/types';
import { GRID_SIZES, MOVE_SLACKS, PATROL_COUNTS, type HarborRouteSettings } from './settings';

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

export function SettingsForm({ value, onChange, disabled }: SettingsFormProps<HarborRouteSettings>) {
  return (
    <div className="form-grid">
      <Seg legend="Grid size" name="size" options={GRID_SIZES} value={value.size} label={(s) => `${cap(s)} (${s === 'small' ? 6 : s === 'medium' ? 7 : 8}×${s === 'small' ? 6 : s === 'medium' ? 7 : 8})`} onPick={(size) => onChange({ ...value, size })} disabled={disabled} />
      <Seg legend="Patrols" name="patrols" options={PATROL_COUNTS} value={value.patrols} label={String} onPick={(patrols) => onChange({ ...value, patrols })} disabled={disabled} />
      <Seg legend="Moves allowed" name="moves" options={MOVE_SLACKS} value={value.moves} label={(m) => (m === 'tight' ? 'Fewest' : m === 'normal' ? 'Fewest + 2' : 'Fewest + 4')} onPick={(moves) => onChange({ ...value, moves })} disabled={disabled} />
      <p className="muted small">Four harbors. A solver finds the fewest turns (waits count) that reach the dock safely, so every harbor can be crossed; the straight route always runs into a patrol.</p>
    </div>
  );
}
