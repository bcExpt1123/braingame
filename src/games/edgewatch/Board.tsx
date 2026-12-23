import type { CSSProperties } from 'react';
import { BRIGHTNESS_ALPHA, FIELD_H, FIELD_W, type CenterChange, type EwState, type Light, type Summary } from './engine';
import type { Brightness } from './settings';

interface Props {
  state: EwState;
  brightness: Brightness;
  visible: Light[];
  change: CenterChange | null;
  running: boolean;
  finished: boolean;
  summary: Summary | null;
  /** Bumped on each press, to replay the button's feedback animation. */
  centerFx: { n: number; kind: 'ok' | 'bad' } | null;
  lightFx: { n: number; kind: 'ok' | 'bad' } | null;
  onCenter: () => void;
  onLight: () => void;
}

const VIEW = `${-FIELD_W} ${-FIELD_H} ${FIELD_W * 2} ${FIELD_H * 2}`;

export function Board({ state, brightness, visible, change, running, finished, summary, centerFx, lightFx, onCenter, onLight }: Props) {
  const color = change ? (change.kind === 'go' ? 'is-go' : 'is-lure') : '';
  return (
    <div className={`ew-board${finished ? ' is-won' : ''}`}>
      <div className="ew-field-wrap">
        <svg className="ew-field" viewBox={VIEW} role="img" aria-label={finished ? 'Map of noticed and missed lights' : 'Watch field: keep your eyes on the middle disc'}>
          <defs>
            <radialGradient id="ew-glow">
              <stop offset="0" stopColor="#fff6d5" />
              <stop offset=".45" stopColor="#fff6d5" stopOpacity=".7" />
              <stop offset="1" stopColor="#fff6d5" stopOpacity="0" />
            </radialGradient>
          </defs>
          {!finished &&
            visible.map((l) => (
              <circle key={l.id} className="ew-light" cx={l.x} cy={l.y} r="9" fill="url(#ew-glow)" style={{ '--a': BRIGHTNESS_ALPHA[brightness] } as CSSProperties} />
            ))}
          {finished &&
            state.lights.map((l, i) =>
              l.status === 'seen' ? (
                <g key={l.id} className="ew-mark is-seen" style={{ '--i': i } as CSSProperties}>
                  <circle cx={l.x} cy={l.y} r="5">
                    <title>{`Light ${l.id + 1}: noticed in ${l.rtMs} ms`}</title>
                  </circle>
                </g>
              ) : (
                <g key={l.id} className="ew-mark is-missed" style={{ '--i': i } as CSSProperties}>
                  <circle cx={l.x} cy={l.y} r="5">
                    <title>{`Light ${l.id + 1}: missed`}</title>
                  </circle>
                </g>
              ),
            )}
          <circle className={`ew-disc ${color}${centerFx ? ` fx-${centerFx.kind}-${centerFx.n % 2}` : ''}`} cx="0" cy="0" r="11" />
          <circle className="ew-fix" cx="0" cy="0" r="1.6" />
        </svg>
        {!running && !finished && <p className="ew-cover">Keep your eyes on the middle disc the whole time. Press when it turns orange; press the light key when you notice a glow anywhere near the edge.</p>}
      </div>
      {finished && summary ? (
        <div className="ew-done">
          <strong>Watch over</strong>
          <span>
            {summary.seen} of {summary.lights} lights noticed
            {summary.medianRtMs !== null ? ` · median ${summary.medianRtMs} ms` : ''} · {summary.falseAlarms} false alarm{summary.falseAlarms === 1 ? '' : 's'} · middle task {Math.round(summary.centerShare * 100)}% right
          </span>
          <span className="ew-legend small">
            <i className="is-seen" /> noticed <i className="is-missed" /> missed
          </span>
          <span className="muted small">This is not an eye test. It shows how well you kept track of the edges while busy in the middle, on this screen, today. If you have concerns about your sight, see an eye professional.</span>
        </div>
      ) : (
        <div className="ew-buttons">
          <button type="button" className={`btn ew-btn is-center${centerFx ? ` fx-${centerFx.kind}-${centerFx.n % 2}` : ''}`} disabled={!running} onPointerDown={(e) => (e.preventDefault(), onCenter())} onKeyDown={(e) => e.key === 'Enter' && onCenter()}>
            <span className="ew-dot" /> Orange <kbd>Space</kbd>
          </button>
          <button type="button" className={`btn ew-btn is-light${lightFx ? ` fx-${lightFx.kind}-${lightFx.n % 2}` : ''}`} disabled={!running} onPointerDown={(e) => (e.preventDefault(), onLight())} onKeyDown={(e) => e.key === 'Enter' && onLight()}>
            ✦ Light <kbd>L</kbd>
          </button>
        </div>
      )}
    </div>
  );
}
