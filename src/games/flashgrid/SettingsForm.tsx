import { useState } from 'react';
import type { SettingsFormProps } from '../../core/games/types';
import {
  BOARD_COUNTS,
  CUSTOM,
  GRID_SIZES,
  LABEL_MODES,
  LABELS_FROM,
  MAX_START_TILES,
  maxTilesFor,
  MIN_START_TILES,
  SHOW_TIMES,
  type FlashGridSettings,
} from './settings';

const range = (a: number, b: number) => Array.from({ length: b - a + 1 }, (_, i) => a + i);

/**
 * Number box that lets you type freely: a value within range applies at once, anything else is
 * brought into range on leaving the box (so typing "10" is not cut off at "1").
 */
function NumberField({
  label, value, min, max, step = 1, disabled, onCommit,
}: {
  label: string; value: number; min: number; max: number; step?: number; disabled?: boolean; onCommit: (n: number) => void;
}) {
  const [draft, setDraft] = useState<string | null>(null);
  return (
    <label className="field">
      <span>{label}</span>
      <input
        type="number"
        min={min}
        max={max}
        step={step}
        value={draft ?? value}
        disabled={disabled}
        onChange={(e) => {
          setDraft(e.target.value);
          const n = Number(e.target.value);
          if (e.target.value !== '' && n >= min && n <= max) onCommit(n);
        }}
        onBlur={() => {
          if (draft) onCommit(Math.min(max, Math.max(min, Number(draft))));
          setDraft(null);
        }}
      />
    </label>
  );
}

export function SettingsForm({ value, onChange, disabled }: SettingsFormProps<FlashGridSettings>) {
  const custom = value.mode === 'custom';
  const set = (patch: Partial<FlashGridSettings>) => onChange({ ...value, ...patch });
  return (
    <div className="form-grid">
      <fieldset className="field" disabled={disabled}>
        <legend>Game</legend>
        <div className="segmented">
          {(['standard', 'custom'] as const).map((m) => (
            <label key={m} className={value.mode === m ? 'active' : undefined}>
              <input type="radio" name="mode" checked={value.mode === m} onChange={() => set({ mode: m })} />
              {m === 'custom' ? 'Custom' : 'Standard'}
            </label>
          ))}
        </div>
      </fieldset>
      {custom ? (
        <>
          <div className="field-row">
            <NumberField
              label={`Boards (${CUSTOM.minBoards}–${CUSTOM.maxBoards})`}
              value={value.boards}
              min={CUSTOM.minBoards}
              max={CUSTOM.maxBoards}
              disabled={disabled}
              onCommit={(boards) => set({ boards })}
            />
            <NumberField
              label={`Starting grid (${CUSTOM.minGrid}–${CUSTOM.maxGrid} per side)`}
              value={value.grid}
              min={CUSTOM.minGrid}
              max={CUSTOM.maxGrid}
              disabled={disabled}
              onCommit={(grid) => set({ grid })}
            />
            <NumberField
              label={`Starting tiles (max ${maxTilesFor(value.grid)} on ${value.grid}×${value.grid})`}
              value={value.startTiles}
              min={CUSTOM.minStartTiles}
              max={maxTilesFor(value.grid)}
              disabled={disabled}
              onCommit={(startTiles) => set({ startTiles })}
            />
          </div>
          <fieldset className="field" disabled={disabled}>
            <legend>Show time</legend>
            <div className="segmented">
              {(['custom', 'unlimited'] as const).map((id) => (
                <label key={id} className={value.show === id ? 'active' : undefined}>
                  <input type="radio" name="show" checked={value.show === id} onChange={() => set({ show: id })} />
                  {id === 'custom' ? 'Timed' : 'Unlimited (Ready button)'}
                </label>
              ))}
            </div>
          </fieldset>
          {value.show !== 'unlimited' && (
            <div className="field-row">
              <NumberField
                label={`Seconds shown (${CUSTOM.minShowMs / 1000}–${CUSTOM.maxShowMs / 1000})`}
                value={value.showMs / 1000}
                min={CUSTOM.minShowMs / 1000}
                max={CUSTOM.maxShowMs / 1000}
                step={0.1}
                disabled={disabled}
                onCommit={(s) => set({ showMs: s * 1000 })}
              />
            </div>
          )}
        </>
      ) : (
        <>
          <label className="field">
            <span>Boards</span>
            <select value={value.boards} disabled={disabled} onChange={(e) => set({ boards: Number(e.target.value) })}>
              {BOARD_COUNTS.map((n) => (
                <option key={n} value={n}>
                  {n} boards
                </option>
              ))}
            </select>
          </label>
          <fieldset className="field" disabled={disabled}>
            <legend>Starting tiles</legend>
            <div className="segmented">
              {range(MIN_START_TILES, MAX_START_TILES).map((n) => (
                <label key={n} className={value.startTiles === n ? 'active' : undefined}>
                  <input type="radio" name="startTiles" checked={value.startTiles === n} onChange={() => set({ startTiles: n })} />
                  {n}
                </label>
              ))}
            </div>
          </fieldset>
          <fieldset className="field" disabled={disabled}>
            <legend>Starting grid</legend>
            <div className="segmented">
              {GRID_SIZES.map((g) => (
                <label key={g} className={value.grid === g ? 'active' : undefined}>
                  <input type="radio" name="grid" checked={value.grid === g} onChange={() => set({ grid: g })} />
                  {g}×{g}
                </label>
              ))}
            </div>
          </fieldset>
          <fieldset className="field" disabled={disabled}>
            <legend>Show time</legend>
            <div className="segmented">
              {SHOW_TIMES.map((s) => (
                <label key={s.id} className={value.show === s.id ? 'active' : undefined}>
                  <input type="radio" name="show" checked={value.show === s.id} onChange={() => set({ show: s.id })} />
                  {s.label} ({s.showMs == null ? 'Ready button' : `${s.showMs / 1000} s`})
                </label>
              ))}
            </div>
          </fieldset>
        </>
      )}
      <fieldset className="field" disabled={disabled}>
        <legend>Row and column labels</legend>
        <div className="segmented">
          {LABEL_MODES.map((l) => (
            <label key={l.id} className={value.labels === l.id ? 'active' : undefined}>
              <input type="radio" name="labels" checked={value.labels === l.id} onChange={() => set({ labels: l.id })} />
              {l.label}
              {l.id === 'auto' && ` (${LABELS_FROM}×${LABELS_FROM} and up)`}
            </label>
          ))}
        </div>
      </fieldset>
      <p className="muted small">
        Some tiles light up together, then go dark. Tap the same tiles, in any order. A perfect board adds a tile (and the grid grows to fit); a
        mistake takes one away. With unlimited show time the tiles stay lit until you press Ready. Arrow keys move between tiles; Enter or Space taps.
      </p>
    </div>
  );
}
