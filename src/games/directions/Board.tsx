import type { CSSProperties } from 'react';
import { stepText, type Point, type Route, type RouteAnswer } from './engine';

/**
 * hold: not started or paused · study: see the start · directions: one direction at a time ·
 * answer: pick the crossing · feedback: the real route is drawn · done: the round is over.
 */
export type Phase = 'hold' | 'study' | 'directions' | 'answer' | 'feedback' | 'done';

interface Props {
  size: number;
  route: Route | undefined;
  phase: Phase;
  /** Index of the direction being given (directions phase). */
  stepIndex: number;
  spoken: boolean;
  showMap: boolean;
  /** The keyboard marker in the answer phase. */
  cursor: Point | null;
  /** The answer whose route is drawn in the feedback and done phases. */
  last: { route: Route; answer: RouteAnswer } | null;
  started: boolean;
  progress: number;
  onPick: (p: Point) => void;
}

/** Map units between two crossings, and the margin around the outer streets. */
const CELL = 100;
const PAD = 46;
/** Half the width of a street. */
const STREET = 13;

const at = (v: number) => PAD + v * CELL;

function Marker({ p, facing }: { p: Point; facing: number }) {
  return (
    <g className="dir-start" transform={`translate(${at(p.x)} ${at(p.y)})`}>
      <circle r={24} />
      <path d="M 0 -15 L 11 9 L 0 3 L -11 9 Z" transform={`rotate(${facing * 90})`} />
    </g>
  );
}

function RouteLine({ route }: { route: Route }) {
  const pts = [route.start, ...route.stops].map((p) => `${at(p.x)},${at(p.y)}`).join(' ');
  return <polyline className="dir-path" points={pts} pathLength={1} />;
}

function Prompt({ phase, route, stepIndex, spoken, last, started }: Pick<Props, 'phase' | 'route' | 'stepIndex' | 'spoken' | 'last' | 'started'>) {
  switch (phase) {
    case 'study':
      return <p className="dir-say">You are at the <strong>dot</strong>, facing the <strong>arrow</strong>.</p>;
    case 'directions': {
      const step = route?.steps[stepIndex];
      return (
        <div className="dir-step" key={stepIndex}>
          <div className="dir-dots" aria-hidden>
            {route?.steps.map((_, i) => <span key={i} className={i < stepIndex ? 'past' : i === stepIndex ? 'now' : undefined} />)}
          </div>
          {spoken ? (
            <p className="dir-say">
              <span aria-hidden>🔊</span> Listen: step {stepIndex + 1} of {route?.steps.length}
            </p>
          ) : (
            <p className="dir-say dir-text">{step ? stepText(step) : ''}</p>
          )}
        </div>
      );
    }
    case 'answer':
      return <p className="dir-say">Where do you end up? <strong>Tap the crossing.</strong></p>;
    case 'feedback':
    case 'done': {
      if (!last) return null;
      const a = last.answer;
      return a.correct ? (
        <p className="dir-say dir-right">✓ Right crossing!</p>
      ) : (
        <p className="dir-say dir-wrong">
          ✗ The route ended at the green ring, {a.off} block{a.off === 1 ? '' : 's'} away.
        </p>
      );
    }
    default:
      return <p className="dir-say muted">{started ? 'Paused' : 'Press Start. Follow the directions in your head, then tap where you end up.'}</p>;
  }
}

export function Board(props: Props) {
  const { size, route, phase, showMap, cursor, last, progress, onPick } = props;
  const span = (size - 1) * CELL + PAD * 2;
  const hidden = phase === 'directions' && !showMap;
  const answering = phase === 'answer';
  const drawn = (phase === 'feedback' || phase === 'done') && last ? last : null;
  const shownRoute = drawn?.route ?? route;
  const showStart = shownRoute && phase !== 'hold';
  const blocks: Point[] = [];
  const crossings: Point[] = [];
  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      crossings.push({ x, y });
      if (x < size - 1 && y < size - 1) blocks.push({ x, y });
    }
  }
  return (
    <div className={`dir-board${phase === 'done' ? ' is-won' : ''}`}>
      <div className="dir-progress" aria-hidden>
        <span style={{ '--p': progress } as CSSProperties} />
      </div>
      <div className="dir-prompt" aria-live="polite">
        <Prompt {...props} />
      </div>
      <div className={`dir-stage${hidden ? ' is-hidden' : ''}${answering ? ' is-answering' : ''}`}>
        <svg className="dir-map" viewBox={`0 0 ${span} ${span}`} role="group" aria-label={`Map, ${size} by ${size} streets`}>
          {blocks.map((b) => (
            <rect
              key={`${b.x},${b.y}`}
              className="dir-block"
              x={at(b.x) + STREET}
              y={at(b.y) + STREET}
              width={CELL - STREET * 2}
              height={CELL - STREET * 2}
              rx={10}
              style={{ '--i': b.x + b.y } as CSSProperties}
            />
          ))}
          {drawn && <RouteLine route={drawn.route} />}
          {crossings.map((c) => {
            const label = `Crossing ${c.x + 1} across, ${c.y + 1} down`;
            return (
              <g
                key={`${c.x},${c.y}`}
                className="dir-crossing"
                transform={`translate(${at(c.x)} ${at(c.y)})`}
                role={answering ? 'button' : undefined}
                aria-label={answering ? label : undefined}
                onPointerDown={
                  answering
                    ? (e) => {
                        e.preventDefault();
                        onPick(c);
                      }
                    : undefined
                }
              >
                <circle className="dir-hit" r={CELL / 2} />
                <circle className="dir-dot" r={7} />
              </g>
            );
          })}
          {drawn && (
            <>
              <circle className="dir-end" cx={at(drawn.route.end.x)} cy={at(drawn.route.end.y)} r={22} />
              {!drawn.answer.correct && (
                <path
                  className="dir-picked"
                  transform={`translate(${at(drawn.answer.picked.x)} ${at(drawn.answer.picked.y)})`}
                  d="M -13 -13 L 13 13 M 13 -13 L -13 13"
                />
              )}
            </>
          )}
          {showStart && shownRoute && <Marker p={shownRoute.start} facing={shownRoute.facing} />}
          {answering && cursor && <circle className="dir-cursor" cx={at(cursor.x)} cy={at(cursor.y)} r={30} />}
        </svg>
        {hidden && <p className="dir-hidden-note">Map hidden: picture the route in your head</p>}
      </div>
    </div>
  );
}
