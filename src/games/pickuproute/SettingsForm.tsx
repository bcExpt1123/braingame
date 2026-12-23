import type { SettingsFormProps } from '../../core/games/types';
import { CAPACITIES, ITEM_COUNTS, MAP_SIZES, SLACKS, type PickupRouteSettings } from './settings';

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

export function SettingsForm({ value, onChange, disabled }: SettingsFormProps<PickupRouteSettings>) {
  return (
    <div className="form-grid">
      <Seg legend="Map size" name="size" options={MAP_SIZES} value={value.size} label={(s) => `${cap(s)} (${s === 'small' ? '4×4' : s === 'medium' ? '5×5' : '6×6'})`} onPick={(size) => onChange({ ...value, size })} disabled={disabled} />
      <Seg legend="Items" name="items" options={ITEM_COUNTS} value={value.items} label={String} onPick={(items) => onChange({ ...value, items })} disabled={disabled} />
      <Seg legend="Van holds" name="capacity" options={CAPACITIES} value={value.capacity} label={(c) => (c === 0 ? 'Any' : String(c))} onPick={(capacity) => onChange({ ...value, capacity })} disabled={disabled} />
      <Seg legend="Fuel" name="slack" options={SLACKS} value={value.slack} label={(s) => (s === 'tight' ? 'Tight (exact)' : s === 'normal' ? 'Normal (+15%)' : 'Roomy (+30%)')} onPick={(slack) => onChange({ ...value, slack })} disabled={disabled} />
      <p className="muted small">Five maps. Every road costs one fuel. A solver finds the shortest route that brings every crate home and sets the fuel from it, so each map can always be cleared. Undo is free; restarting a map costs a little.</p>
    </div>
  );
}
