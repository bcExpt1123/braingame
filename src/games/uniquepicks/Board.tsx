import type { CSSProperties } from 'react';
import { gridFor, type RoundResult, type RoundState, type UniqueSummary } from './engine';
import { ITEMS, SHAPE_PATHS } from './items';
import type { UniquePicksSettings } from './settings';

interface Props {
  settings: UniquePicksSettings;
  state: RoundState;
  roundNo: number;
  playing: boolean;
  /** Id that joined on the last pick, shown with a "new" mark. */
  added: number | null;
  results: readonly RoundResult[];
  summary: UniqueSummary | null;
  onPick: (id: number) => void;
}

export function ItemGlyph({ id, size = 44 }: { id: number; size?: number }) {
  const it = ITEMS[id];
  return (
    <svg width={size} height={size} viewBox="0 0 40 40" aria-hidden>
      <path d={SHAPE_PATHS[it.shape]} fill={it.color} fillRule="evenodd" stroke="rgb(0 0 0 / .18)" strokeWidth="1.2" />
    </svg>
  );
}

export function Board({ settings, state, roundNo, playing, added, results, summary, onPick }: Props) {
  const { cols, rows } = gridFor(settings);
  const byCell = new Map(state.cells.map((c, i) => [c, state.tray[i]]));
  const end = state.end;
  const won = summary != null;
  const repeatAt = end?.kind === 'repeat' ? state.picked.indexOf(end.id) + 1 : 0;
  let caption;
  if (won) caption = <span className="up-verdict is-good">{summary.picks} unique picks · best round {summary.bestRound}</span>;
  else if (end?.kind === 'repeat')
    caption = (
      <span className="up-verdict is-bad">
        Already picked ({ITEMS[end.id].label}, pick {repeatAt}). Round over: {state.picked.length} unique.
      </span>
    );
  else if (end?.kind === 'cleared') caption = <span className="up-verdict is-good">All {state.tray.length} picked. Round cleared!</span>;
  else if (!playing) caption = <>Press <strong>Start</strong>. Tap a different item each turn.</>;
  else caption = state.picked.length === 0 ? 'Tap any item.' : 'Tap one you haven’t picked yet.';

  return (
    <div className={`up-board${won ? ' is-won' : ''}`}>
      <div className="up-top">
        <span className="up-chip">
          Round {Math.min(roundNo, settings.rounds)} / {settings.rounds}
        </span>
        <span className="up-chip">
          {state.picked.length} picked · {state.tray.length} in tray
        </span>
      </div>
      <div className="up-tray" style={{ '--cols': cols, '--rows': rows } as CSSProperties} role="group" aria-label="Tray">
        {Array.from({ length: cols * rows }, (_, cell) => {
          const id = byCell.get(cell);
          if (id == null) return <span key={`e${cell}`} className="up-cell" />;
          const wasPicked = state.picked.includes(id);
          const cls = [
            'up-item',
            end && wasPicked ? 'is-picked' : '',
            end?.kind === 'repeat' && end.id === id ? 'is-repeat' : '',
            added === id && !end ? 'is-new' : '',
          ].join(' ');
          return (
            <button
              key={`${id}-${state.picked.length}`}
              type="button"
              className={cls}
              style={{ '--d': cell } as CSSProperties}
              disabled={!playing || end != null}
              aria-label={ITEMS[id].label}
              onClick={() => onPick(id)}
            >
              <ItemGlyph id={id} />
              {added === id && !end && <span className="up-new">new</span>}
              {end && wasPicked && <span className="up-order">{state.picked.indexOf(id) + 1}</span>}
            </button>
          );
        })}
      </div>
      <p className="up-caption" aria-live="polite">
        {caption}
      </p>
      <div className="up-rounds" aria-hidden>
        {results.map((r, i) => (
          <span key={i} className={r.cleared ? 'is-cleared' : ''} style={{ '--i': i } as CSSProperties}>
            {r.picks}
          </span>
        ))}
      </div>
    </div>
  );
}
