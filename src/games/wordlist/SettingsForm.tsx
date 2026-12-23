import type { SettingsFormProps } from '../../core/games/types';
import { LENGTHS, LIST_KINDS, TRY_COUNTS, WORD_TIMES, type WordListSettings } from './settings';

function Seg<T extends string | number | boolean>({ legend, name, options, value, label, onPick, disabled }: { legend: string; name: string; options: readonly T[]; value: T; label: (v: T) => string; onPick: (v: T) => void; disabled: boolean }) {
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

export function SettingsForm({ value, onChange, disabled }: SettingsFormProps<WordListSettings>) {
  return (
    <div className="form-grid">
      <Seg legend="List length" name="length" options={LENGTHS} value={value.length} label={(n) => `${n} words`} onPick={(length) => onChange({ ...value, length })} disabled={disabled} />
      <Seg legend="Time per word" name="wordMs" options={WORD_TIMES} value={value.wordMs} label={(ms) => `${ms / 1000} s`} onPick={(wordMs) => onChange({ ...value, wordMs })} disabled={disabled} />
      <Seg legend="Tries" name="tries" options={TRY_COUNTS} value={value.tries} label={String} onPick={(tries) => onChange({ ...value, tries })} disabled={disabled} />
      <Seg legend="Words" name="kind" options={LIST_KINDS.map((k) => k.id)} value={value.kind} label={(id) => LIST_KINDS.find((k) => k.id === id)!.label} onPick={(kind) => onChange({ ...value, kind })} disabled={disabled} />
      <Seg legend="Delay before recall" name="delay" options={[true, false] as const} value={value.delay} label={(d) => (d ? '20 s of sums' : 'Off')} onPick={(delay) => onChange({ ...value, delay })} disabled={disabled} />
      <p className="muted small">
        The list is longer than you can hold in mind at once, and order doesn’t matter. Grouped lists use four topics (fruit, tools, …); spotting them helps.
        The same list comes back for each try, so you can see it stick.
      </p>
    </div>
  );
}
