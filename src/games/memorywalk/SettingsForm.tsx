import type { SettingsFormProps } from '../../core/games/types';
import { ANSWER_MODES, RECALL_ORDERS, STOP_COUNTS, STOP_TIMES, type MemoryWalkSettings } from './settings';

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

export function SettingsForm({ value, onChange, disabled }: SettingsFormProps<MemoryWalkSettings>) {
  return (
    <div className="form-grid">
      <Seg legend="Stops" name="stops" options={STOP_COUNTS} value={value.stops} label={String} onPick={(stops) => onChange({ ...value, stops })} disabled={disabled} />
      <Seg legend="Time per stop" name="stopMs" options={STOP_TIMES} value={value.stopMs} label={(ms) => `${ms / 1000} s`} onPick={(stopMs) => onChange({ ...value, stopMs })} disabled={disabled} />
      <Seg legend="Recall order" name="order" options={RECALL_ORDERS.map((o) => o.id)} value={value.order} label={(id) => RECALL_ORDERS.find((o) => o.id === id)!.label} onPick={(order) => onChange({ ...value, order })} disabled={disabled} />
      <Seg legend="Answer" name="answer" options={ANSWER_MODES.map((a) => a.id)} value={value.answer} label={(id) => ANSWER_MODES.find((a) => a.id === id)!.label} onPick={(answer) => onChange({ ...value, answer })} disabled={disabled} />
      <p className="muted small">
        Walk through the house stop by stop and picture each item in its place (the memory palace technique). Then walk the route again and say what was at
        each stop. The house and route stay the same every game; only the items change. Fewer stops use the start of the route.
      </p>
    </div>
  );
}
