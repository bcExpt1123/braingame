import type { SettingsFormProps } from '../../core/games/types';
import { BALL_COUNTS, maxTargetsFor, MIN_TARGETS, MOVE_TIMES, ROUNDS, SPEEDS, type BallTrackSettings } from './settings';

export function SettingsForm({ value, onChange, disabled }: SettingsFormProps<BallTrackSettings>) {
  const maxT = maxTargetsFor(value.balls);
  return (
    <div className="form-grid">
      <label className="field">
        <span>Balls</span>
        <select
          value={value.balls}
          disabled={disabled}
          onChange={(e) => {
            const balls = Number(e.target.value) as BallTrackSettings['balls'];
            onChange({ ...value, balls, targets: Math.min(value.targets, maxTargetsFor(balls)) });
          }}
        >
          {BALL_COUNTS.map((n) => (
            <option key={n} value={n}>
              {n} balls
            </option>
          ))}
        </select>
      </label>
      <label className="field">
        <span>Targets{value.adaptive ? ' to start' : ''}</span>
        <select value={value.targets} disabled={disabled} onChange={(e) => onChange({ ...value, targets: Number(e.target.value) })}>
          {Array.from({ length: maxT - MIN_TARGETS + 1 }, (_, i) => MIN_TARGETS + i).map((n) => (
            <option key={n} value={n}>
              {n} targets
            </option>
          ))}
        </select>
      </label>
      <fieldset className="field" disabled={disabled}>
        <legend>Speed</legend>
        <div className="segmented">
          {SPEEDS.map((s) => (
            <label key={s.id} className={value.speed === s.id ? 'active' : undefined}>
              <input type="radio" name="speed" checked={value.speed === s.id} onChange={() => onChange({ ...value, speed: s.id })} />
              {s.label}
            </label>
          ))}
        </div>
      </fieldset>
      <fieldset className="field" disabled={disabled}>
        <legend>Moving for</legend>
        <div className="segmented">
          {MOVE_TIMES.map((t) => (
            <label key={t} className={value.moveSec === t ? 'active' : undefined}>
              <input type="radio" name="moveSec" checked={value.moveSec === t} onChange={() => onChange({ ...value, moveSec: t })} />
              {t} s
            </label>
          ))}
        </div>
      </fieldset>
      <fieldset className="field" disabled={disabled}>
        <legend>Adaptive targets</legend>
        <div className="segmented">
          {[true, false].map((on) => (
            <label key={String(on)} className={value.adaptive === on ? 'active' : undefined} title={on ? 'One more target after a perfect round, one fewer after missing two' : undefined}>
              <input type="radio" name="adaptive" checked={value.adaptive === on} onChange={() => onChange({ ...value, adaptive: on })} />
              {on ? 'On' : 'Off'}
            </label>
          ))}
        </div>
      </fieldset>
      <p className="muted small">
        {ROUNDS} rounds. Some balls light up, then all of them move. When they stop, tap the ones that lit up.
        {value.adaptive ? ' A perfect round adds a target; missing two or more takes one away.' : ''}
      </p>
    </div>
  );
}
