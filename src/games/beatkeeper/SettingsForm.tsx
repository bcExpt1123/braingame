import type { SettingsFormProps } from '../../core/games/types';
import { BPM, PAD_COUNTS, START_LENGTHS, TEMPOS, TOLERANCE_MS, TOLERANCES, ROUNDS, type BeatKeeperSettings } from './settings';

export function SettingsForm({ value, onChange, disabled }: SettingsFormProps<BeatKeeperSettings>) {
  const seg = <K extends keyof BeatKeeperSettings>(key: K, label: string, options: readonly BeatKeeperSettings[K][], text: (o: BeatKeeperSettings[K]) => string) => (
    <fieldset className="field" disabled={disabled}>
      <legend>{label}</legend>
      <div className="segmented">
        {options.map((o) => (
          <label key={String(o)} className={value[key] === o ? 'active' : undefined}>
            <input type="radio" name={`bk-${key}`} checked={value[key] === o} onChange={() => onChange({ ...value, [key]: o })} />
            {text(o)}
          </label>
        ))}
      </div>
    </fieldset>
  );
  const cap = (s: string) => s[0].toUpperCase() + s.slice(1);
  return (
    <div className="form-grid">
      {seg('pads', 'Pads', PAD_COUNTS, String)}
      {seg('startLength', 'First rhythm', START_LENGTHS, (n) => `${n} notes`)}
      {seg('tempo', 'Tempo', TEMPOS, (t) => `${cap(t)} (${BPM[t]} bpm)`)}
      {seg('tolerance', 'Timing', TOLERANCES, (t) => `${cap(t)} (±${TOLERANCE_MS[t]} ms)`)}
      <p className="muted small">
        {ROUNDS} rhythms. Listen and watch, then play it back on the pads with the same timing. A perfect playback adds a note; missing more than half takes one away.
        Sound helps, but the lights show every note.
      </p>
    </div>
  );
}
