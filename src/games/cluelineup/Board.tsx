import type { CSSProperties, ReactNode } from 'react';
import { clueText, type Puzzle, type Summary } from './engine';
import { ItemIcon, ITEMS } from './items';

export type Phase = 'hold' | 'solve' | 'solved' | 'shown' | 'done';
export type Selected = { kind: 'slot'; i: number } | null;

interface Props {
  puzzle: Puzzle;
  phase: Phase;
  lineup: (number | null)[];
  selected: Selected;
  broken: number[];
  puzzleNo: number;
  puzzles: number;
  summary: Summary | null;
  onSlot: (i: number) => void;
  onTray: (item: number) => void;
  onCheck: () => void;
  onShow: () => void;
  onNext: () => void;
}

const MARK = '\u0000';

/** A clue as text with each item's icon and name. */
function ClueLine({ puzzle, i }: { puzzle: Puzzle; i: number }) {
  const text = clueText(puzzle.clues[i], puzzle.n, (k) => `${MARK}${k}${MARK}`);
  const parts: ReactNode[] = text.split(MARK).map((s, j) =>
    j % 2 ? (
      <span key={j} className="cl-name">
        <ItemIcon item={Number(s)} className="cl-mini" />
        {ITEMS[Number(s)].name}
      </span>
    ) : (
      s
    ),
  );
  return <>{parts}</>;
}

export function Board({ puzzle, phase, lineup, selected, broken, puzzleNo, puzzles, summary, onSlot, onTray, onCheck, onShow, onNext }: Props) {
  const n = puzzle.n;
  const placed = new Set(lineup.filter((x): x is number => x != null));
  const full = placed.size === n;
  const playing = phase === 'solve';
  const won = phase === 'done';
  const finished = phase === 'solved' || phase === 'shown';
  return (
    <div className={`cl-board${won ? ' is-won' : ''}`}>
      <div className="cl-top">
        <span className="cl-chip">
          Puzzle {Math.min(puzzleNo, puzzles)}/{puzzles}
        </span>
        <span className="cl-progress" aria-hidden>
          <span style={{ '--p': (puzzleNo - (finished || won ? 0 : 1)) / puzzles } as CSSProperties} />
        </span>
      </div>
      {phase === 'hold' ? (
        <div className="cl-intro">Press Start. Put the items in a row so every clue is true: there is exactly one way.</div>
      ) : (
        <ol className="cl-clues">
          {puzzle.clues.map((_, i) => (
            <li key={`${puzzleNo}-${i}`} className={broken.includes(i) ? 'is-broken' : undefined} style={{ '--i': i } as CSSProperties}>
              <ClueLine puzzle={puzzle} i={i} />
            </li>
          ))}
        </ol>
      )}
      <div className={`cl-row${phase === 'solved' ? ' is-solved' : ''}`} style={{ '--n': n } as CSSProperties} role="group" aria-label="Lineup, left to right">
        {lineup.map((item, i) => (
          <button
            key={i}
            type="button"
            className={`cl-slot${item == null ? ' is-empty' : ''}${selected?.i === i ? ' is-selected' : ''}`}
            style={{ '--i': i } as CSSProperties}
            disabled={!playing}
            aria-label={`Spot ${i + 1}: ${item == null ? 'empty' : ITEMS[item].name}`}
            onClick={() => onSlot(i)}
          >
            {item != null ? <ItemIcon item={item} className="cl-icon" /> : <span className="cl-spot">{i + 1}</span>}
            {item != null && <span className="cl-label">{ITEMS[item].name}</span>}
          </button>
        ))}
      </div>
      {!won && (
        <div className="cl-tray" role="group" aria-label="Items to place">
          {Array.from({ length: n }, (_, item) => (
            <button key={item} type="button" className={`cl-token${placed.has(item) ? ' is-placed' : ''}`} disabled={!playing || placed.has(item)} aria-label={`${ITEMS[item].name} (key ${item + 1})`} onClick={() => onTray(item)}>
              <kbd className="cl-kbd">{item + 1}</kbd>
              <ItemIcon item={item} className="cl-icon" />
              <span className="cl-label">{ITEMS[item].name}</span>
            </button>
          ))}
        </div>
      )}
      <div className="cl-status" aria-live="polite">
        {phase === 'solve' && broken.length > 0 && `Not yet: ${broken.length} clue${broken.length === 1 ? '' : 's'} broken (marked).`}
        {phase === 'solve' && broken.length === 0 && (selected ? `Spot ${selected.i + 1} picked: tap an item to put it there, or another spot to swap.` : 'Tap items to fill the row from the left. Tap a spot to pick it.')}
        {phase === 'solved' && 'Solved!'}
        {phase === 'shown' && 'Here is the answer.'}
      </div>
      <div className="cl-actions">
        {playing && (
          <>
            <button type="button" className="btn primary" disabled={!full} onClick={onCheck}>
              Check <span className="cl-key">(Enter)</span>
            </button>
            <button type="button" className="btn" onClick={onShow}>
              Show answer
            </button>
          </>
        )}
        {finished && (
          <button type="button" className="btn primary" onClick={onNext} autoFocus>
            {puzzleNo >= puzzles ? 'See results' : 'Next puzzle'} <span className="cl-key">(Enter)</span>
          </button>
        )}
      </div>
      {won && summary && (
        <div className="cl-done">
          <strong>Done!</strong>
          <span className="small">
            {summary.solved} of {summary.puzzles} solved{summary.wrongChecks ? ` · ${summary.wrongChecks} wrong check${summary.wrongChecks === 1 ? '' : 's'}` : ' · no wrong checks'}
          </span>
        </div>
      )}
      <p className="cl-hint muted small">Keys: 1–{n} place an item, Backspace takes the last one back, Enter checks.</p>
    </div>
  );
}
