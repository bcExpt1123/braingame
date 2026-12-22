import type { SettingsFormProps } from '../../core/games/types';
import { GRIDS, pairCount, type SoundPairsSettings } from './settings';

export function SettingsForm({ value, onChange, disabled }: SettingsFormProps<SoundPairsSettings>) {
  return (
    <div className="form-grid">
      <fieldset className="field" disabled={disabled}>
        <legend>Grid</legend>
        <div className="segmented">
          {GRIDS.map((g) => (
            <label key={g.id} className={value.grid === g.id ? 'active' : undefined} title={`${pairCount(g.id)} pairs`}>
              <input type="radio" name="grid" checked={value.grid === g.id} onChange={() => onChange({ ...value, grid: g.id })} />
              {g.rows}×{g.cols}
            </label>
          ))}
        </div>
      </fieldset>
      <fieldset className="field" disabled={disabled}>
        <legend>Sounds</legend>
        <div className="segmented">
          <label className={value.sounds === 'tones' ? 'active' : undefined}>
            <input type="radio" name="sounds" checked={value.sounds === 'tones'} onChange={() => onChange({ ...value, sounds: 'tones' })} />
            Tones
          </label>
          <label className={value.sounds === 'syllables' ? 'active' : undefined}>
            <input type="radio" name="sounds" checked={value.sounds === 'syllables'} onChange={() => onChange({ ...value, sounds: 'syllables' })} />
            Syllables
          </label>
        </div>
      </fieldset>
      <p className="muted small">
        🔊 Turn your sound on. {value.sounds === 'tones' ? 'Tones are short note patterns: one note, or two notes going up or down.' : 'Syllables are simple synthesized sounds like "sa", "shi" or "hu".'} Flip two cards at a time to find matching sounds.
      </p>
    </div>
  );
}
