import { memo, type CSSProperties } from 'react';
import { rgbCss, type Rgb8 } from './color';
import { deltaText, summarize, type ShadeSpotState } from './engine';
import type { DiffType } from './settings';

/** Feedback for the last tap, with a key so the same result can flash twice in a row. */
export interface Flash {
  kind: 'hit' | 'miss';
  index: number;
  key: number;
}

interface Props {
  state: ShadeSpotState;
  /** 1 → 0 as the round runs out. */
  timeLeft: number;
  remainingMs: number;
  /** False before Start: the first grid stays hidden so it can't be searched early. */
  started: boolean;
  won: boolean;
  flash: Flash | null;
  onPick: (index: number) => void;
}

const TYPE_HINT: Record<DiffType, string> = { hue: 'a different hue', lightness: 'lighter or darker', saturation: 'more or less vivid' };
const TYPE_LABEL: Record<DiffType, string> = { hue: 'Hue', lightness: 'Lightness', saturation: 'Saturation' };

const Tile = memo(function Tile({
  index, n, color, mark, innerKey, disabled, onPick,
}: { index: number; n: number; color: Rgb8; mark?: 'hit' | 'miss' | 'odd'; innerKey: string; disabled: boolean; onPick: (i: number) => void }) {
  const r = Math.floor(index / n);
  const c = index % n;
  return (
    <button
      type="button"
      className={`ss-tile${mark ? ` is-${mark}` : ''}`}
      style={{ '--d': r + c } as CSSProperties}
      disabled={disabled}
      aria-label={`Row ${r + 1}, column ${c + 1}`}
      onPointerDown={(e) => {
        e.preventDefault();
        onPick(index);
      }}
      onKeyDown={(e) => {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          onPick(index);
        }
      }}
    >
      {/* Only this layer is re-keyed (new grid, new flash), so the button keeps keyboard focus. */}
      <span className={`ss-swatch${mark === 'miss' ? ' flash-miss' : ''}`} key={innerKey} style={{ background: rgbCss(color) }} />
    </button>
  );
});

function Summary({ state }: { state: ShadeSpotState }) {
  const s = summarize(state);
  const rows = (Object.entries(s.byType) as [DiffType, NonNullable<(typeof s.byType)[DiffType]>][]).filter(([, v]) => v.found || v.wrongTaps);
  return (
    <div className="ss-done">
      <strong>{s.found} found</strong>
      <span className="small">
        {s.points} points{s.found ? ` · median ${(s.medianRtMs / 1000).toFixed(2)} s` : ''}
        {s.wrongTaps ? ` · ${s.wrongTaps} wrong` : ''}
      </span>
      {rows.length > 0 && (
        <table className="ss-table small">
          <thead>
            <tr>
              <th />
              <th>Smallest found</th>
              <th>Ended at</th>
            </tr>
          </thead>
          <tbody>
            {rows.map(([t, v]) => (
              <tr key={t} className={s.hardest === t ? 'is-hardest' : undefined}>
                <th>{TYPE_LABEL[t]}</th>
                <td>{v.finest != null ? deltaText(v.finest) : '—'}</td>
                <td>{deltaText(v.final)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      )}
      {s.hardest && <span className="small">Hardest for you: {TYPE_LABEL[s.hardest].toLowerCase()}</span>}
    </div>
  );
}

export function Board({ state, timeLeft, remainingMs, started, won, flash, onPick }: Props) {
  const g = state.grid;
  const playing = started && !won;
  const shown = state.found.length;
  const last = state.found.at(-1);
  return (
    <div className={`ss-board${won ? ' is-won' : ''}`} style={{ '--g': g.n } as CSSProperties}>
      <div className="qm-top">
        <span className="qm-chip">Found {shown}</span>
        {last && flash?.kind === 'hit' && (
          <span className="qm-chip is-hot" key={flash.key}>
            +{last.points}
          </span>
        )}
        <span className="qm-chip qm-clock">{Math.ceil(remainingMs / 1000)} s</span>
      </div>
      <div className="qm-timebar" aria-hidden>
        <span style={{ '--p': Math.max(0, timeLeft) } as CSSProperties} />
      </div>
      <p className="ss-hint muted small" aria-live="polite">
        {won ? (
          'Time!'
        ) : started ? (
          <>
            Find the tile that is <strong>{TYPE_HINT[g.type]}</strong> · {deltaText(g.delta)}
          </>
        ) : (
          'One tile is a slightly different shade. Find it.'
        )}
      </p>
      <div className="ss-stage">
        <div className="ss-grid" role="group" aria-label="Tiles">
          {Array.from({ length: g.n * g.n }, (_, i) =>
            started ? (
              <Tile
                key={i}
                index={i}
                n={g.n}
                color={i === g.oddIndex ? g.odd : g.base}
                innerKey={`${shown}-${flash?.index === i && flash.kind === 'miss' ? flash.key : 0}`}
                mark={won && i === g.oddIndex ? 'odd' : flash?.index === i && flash.kind === 'miss' && !won ? 'miss' : undefined}
                disabled={!playing}
                onPick={onPick}
              />
            ) : (
              <span key={i} className="ss-tile ss-blank" style={{ '--d': Math.floor(i / g.n) + (i % g.n) } as CSSProperties} />
            ),
          )}
        </div>
      </div>
      {won && <Summary state={state} />}
    </div>
  );
}
