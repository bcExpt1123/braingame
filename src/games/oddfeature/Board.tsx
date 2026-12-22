import type { CSSProperties } from 'react';
import { describeObj, type Board as BoardData, type BoardResult, type Obj, type OddSummary } from './engine';

const FILL = ['#e0473a', '#3f6fe0', '#1f9e6e', '#d9a21b'];
const PATH = [
  'M20 5a15 15 0 1 0 0.01 0Z',
  'M6 6h28v28H6Z',
  'M20 4L37 34H3Z',
  'M20 2L38 20L20 38L2 20Z',
];

export function ObjGlyph({ o, id }: { o: Obj; id: string }) {
  const color = FILL[o[1]];
  const pattern = o[2];
  const small = o[3] === 1;
  const fill = pattern === 0 ? color : pattern === 3 ? 'none' : `url(#${id}-p)`;
  return (
    <svg viewBox="0 0 40 40" className="of-glyph" aria-hidden>
      {(pattern === 1 || pattern === 2) && (
        <defs>
          <pattern id={`${id}-p`} width="6" height="6" patternUnits="userSpaceOnUse" patternTransform={pattern === 1 ? 'rotate(45)' : undefined}>
            <rect width="6" height="6" fill="#fff" />
            {pattern === 1 ? <rect width="3" height="6" fill={color} /> : <circle cx="3" cy="3" r="1.6" fill={color} />}
          </pattern>
        </defs>
      )}
      <g transform={small ? 'translate(20 20) scale(.62) translate(-20 -20)' : undefined}>
        <path d={PATH[o[0]]} fill={fill} stroke={color} strokeWidth={pattern === 3 ? 4 : 2} strokeLinejoin="round" />
      </g>
    </svg>
  );
}

interface Props {
  board: BoardData;
  n: number;
  rounds: number;
  features: number;
  playing: boolean;
  started: boolean;
  /** Wrong taps this board: the tapped object and its twin get marked. */
  wrong: { i: number; twin: number; key: number } | null;
  /** Set when the board is over: found, or time ran out. */
  reveal: 'found' | 'timeout' | null;
  timeLeft: number;
  secondsLeft: number;
  results: readonly BoardResult[];
  summary: OddSummary | null;
  onTap: (i: number) => void;
}

export function Board({ board, n, rounds, features, playing, started, wrong, reveal, timeLeft, secondsLeft, results, summary, onTap }: Props) {
  const won = summary != null;
  const byCell = new Map(board.cells.map((c, i) => [c, i]));
  return (
    <div className={`of-board${won ? ' is-won' : ''}`}>
      <div className="of-top">
        <span className="of-chip">Board {Math.min(n, rounds)} / {rounds}</span>
        <span className="of-chip">{secondsLeft}s</span>
        <span className="of-chip">{results.filter((r) => r.found).length} found</span>
      </div>
      <div className="of-timebar" aria-hidden>
        <span style={{ '--p': timeLeft } as CSSProperties} />
      </div>
      <div className="of-field" style={{ '--cols': board.cols } as CSSProperties} role="group" aria-label="Objects">
        {Array.from({ length: board.cols * board.rows }, (_, cell) => {
          const i = byCell.get(cell);
          if (i == null || !started) return <span key={`e${cell}`} className="of-cell" />;
          const o = board.objects[i];
          const cls = [
            'of-obj',
            reveal && i === board.odd ? 'is-odd' : '',
            wrong && (i === wrong.i || i === wrong.twin) ? 'is-twin' : '',
            wrong && i === wrong.i ? 'is-wrong' : '',
          ].join(' ');
          return (
            <button
              key={`${n}-${i}${wrong && i === wrong.i ? `-${wrong.key}` : ''}`}
              type="button"
              className={cls}
              disabled={!playing || reveal != null}
              aria-label={describeObj(o, features)}
              onPointerDown={(e) => {
                if (e.button !== 0) return;
                e.preventDefault();
                onTap(i);
              }}
              onKeyDown={(e) => {
                if (e.key === 'Enter' || e.key === ' ') {
                  e.preventDefault();
                  onTap(i);
                }
              }}
            >
              <ObjGlyph o={o} id={`of${n}-${i}`} />
            </button>
          );
        })}
      </div>
      <p className="of-caption" aria-live="polite">
        {won && summary
          ? `${summary.found} of ${summary.boards} found · median ${(summary.medianMs / 1000).toFixed(1)} s`
          : reveal === 'found'
            ? 'Found it!'
            : reveal === 'timeout'
              ? 'Time! Here it was.'
              : wrong
                ? 'That one has a twin (both marked).'
                : started
                  ? 'Find the one object without a twin.'
                  : 'Press Start. Every object has a twin except one.'}
      </p>
      <div className="of-strip" aria-hidden>
        {results.map((r, i) => (
          <span key={i} className={r.found ? (r.wrongTaps ? 'is-some' : 'is-found') : 'is-missed'} style={{ '--i': i } as CSSProperties} />
        ))}
      </div>
    </div>
  );
}
