import type { SettingsFormProps } from '../../core/games/types';
import { hasSpeechApi } from '../listenback/speech';
import { pairName, pairsFor } from './engine';
import { PAIR_SETS, SPEEDS, TRIAL_COUNTS, type SoundAlikeSettings } from './settings';

export function SettingsForm({ value, onChange, disabled }: SettingsFormProps<SoundAlikeSettings>) {
  return (
    <div className="form-grid">
      <fieldset className="field" disabled={disabled}>
        <legend>Syllable pairs</legend>
        <div className="segmented">
          {PAIR_SETS.map((p) => (
            <label key={p.id} className={value.pairs === p.id ? 'active' : undefined}>
              <input type="radio" name="pairs" checked={value.pairs === p.id} onChange={() => onChange({ ...value, pairs: p.id })} />
              {p.label}
            </label>
          ))}
        </div>
      </fieldset>
      <fieldset className="field" disabled={disabled}>
        <legend>Trials</legend>
        <div className="segmented">
          {TRIAL_COUNTS.map((n) => (
            <label key={n} className={value.trials === n ? 'active' : undefined}>
              <input type="radio" name="trials" checked={value.trials === n} onChange={() => onChange({ ...value, trials: n })} />
              {n}
            </label>
          ))}
        </div>
      </fieldset>
      <fieldset className="field" disabled={disabled}>
        <legend>Playback speed</legend>
        <div className="segmented">
          {SPEEDS.map((s) => (
            <label key={s.id} className={value.speed === s.id ? 'active' : undefined}>
              <input type="radio" name="speed" checked={value.speed === s.id} onChange={() => onChange({ ...value, speed: s.id })} />
              {s.label}
            </label>
          ))}
        </div>
      </fieldset>
      <p className="muted small">
        Turn your sound on. One syllable of a pair is spoken; pick the one you heard. Pairs in this set: {pairsFor(value.pairs).map(pairName).join(', ')}.
      </p>
      {!hasSpeechApi() && <p className="sa-warn small">This browser can't speak text, so Sound Alike can't be played here. Try another browser.</p>}
    </div>
  );
}
