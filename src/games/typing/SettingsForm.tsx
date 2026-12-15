import type { SettingsFormProps } from '../../core/games/types';
import { DURATIONS, inputHint, LANG_NAME, LANGS, modeName, modesFor, type TypingSettings } from './settings';

const MODE_TITLE = { keys: 'One key or character at a time', sequences: 'Runs of 6–10 digits, no symbols', words: 'One word or number at a time', text: 'Whole sentences or lines' } as const;

export function SettingsForm({ value, onChange, disabled }: SettingsFormProps<TypingSettings>) {
  const hint = inputHint(value.lang);
  return (
    <div className="form-grid">
      <fieldset className="field" disabled={disabled}>
        <legend>Type</legend>
        <div className="segmented">
          {LANGS.map((l) => (
            <label key={l} className={value.lang === l ? 'active' : undefined}>
              <input type="radio" name="lang" checked={value.lang === l} onChange={() => onChange({ ...value, lang: l, mode: modesFor(l).includes(value.mode) ? value.mode : 'words' })} />
              {LANG_NAME[l]}
            </label>
          ))}
        </div>
      </fieldset>
      <fieldset className="field" disabled={disabled}>
        <legend>Mode</legend>
        <div className="segmented">
          {modesFor(value.lang).map((m) => (
            <label key={m} className={value.mode === m ? 'active' : undefined} title={MODE_TITLE[m]}>
              <input type="radio" name="mode" checked={value.mode === m} onChange={() => onChange({ ...value, mode: m })} />
              {modeName(value.lang, m)}
            </label>
          ))}
        </div>
      </fieldset>
      <fieldset className="field" disabled={disabled}>
        <legend>Round</legend>
        <div className="segmented">
          {DURATIONS.map((d) => (
            <label key={d} className={value.durationSec === d ? 'active' : undefined}>
              <input type="radio" name="durationSec" checked={value.durationSec === d} onChange={() => onChange({ ...value, durationSec: d })} />
              {d} s
            </label>
          ))}
        </div>
      </fieldset>
      <p className="muted small">
        Type what is shown as fast and as accurately as you can. A wrong key is not taken: type the right one to go on.{hint ? ` ${hint}` : ''}
      </p>
    </div>
  );
}
