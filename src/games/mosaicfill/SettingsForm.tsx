import type { SettingsFormProps } from '../../core/games/types';
import { OUTLINE_SIZES, PIECE_COUNTS, TURNINGS, type MosaicFillSettings } from './settings';

const cap = (s: string) => s[0].toUpperCase() + s.slice(1);
const TURN_LABEL = { none: 'None', rotate: 'Rotate', flip: 'Rotate + flip' } as const;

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

export function SettingsForm({ value, onChange, disabled }: SettingsFormProps<MosaicFillSettings>) {
  return (
    <div className="form-grid">
      <Seg legend="Outline size" name="size" options={OUTLINE_SIZES} value={value.size} label={(s) => `${cap(s)} (${s === 'small' ? 16 : s === 'medium' ? 23 : 31} cells)`} onPick={(size) => onChange({ ...value, size })} disabled={disabled} />
      <Seg legend="Pieces" name="pieces" options={PIECE_COUNTS} value={value.pieces} label={String} onPick={(pieces) => onChange({ ...value, pieces })} disabled={disabled} />
      <Seg legend="Turning" name="turning" options={TURNINGS} value={value.turning} label={(t) => TURN_LABEL[t]} onPick={(turning) => onChange({ ...value, turning })} disabled={disabled} />
      <p className="muted small">Three outlines per game. Each is cut into pieces, so it can always be filled exactly. With turning on, pieces arrive turned (and mirrored, with flip) and you turn them back.</p>
    </div>
  );
}
