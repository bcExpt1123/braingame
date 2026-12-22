import { useEffect, useRef, type CSSProperties, type PointerEvent as ReactPointerEvent } from 'react';
import { formatDistance, type ViewingSetup } from '../../core/viewing/viewingSetup';
import type { Phase } from './RingReaderGame';
import { dpr, screenWidth } from './RingReaderGame';
import { directionsFor, radiusPx, RADII, spotAt, summarize, type RingState, type Trial, type TrialRecord } from './engine';
import { FieldLetter } from './Letters';
import { letterPx, MASK_CHAR } from './letters';

interface Props {
  state: RingState;
  trial: Trial;
  phase: Phase;
  last: TrialRecord | null;
  half: number;
  setup: ViewingSetup | null;
  started: boolean;
  paused: boolean;
  won: boolean;
  onHalf: (half: number) => void;
  onAnswer: (letter: string) => void;
}

const DIR_LABEL = { right: 'Right', down: 'Below', left: 'Left', up: 'Above' } as const;

export function Board({ state, trial, phase, last, half, setup, started, paused, won, onHalf, onAnswer }: Props) {
  const fieldRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    const el = fieldRef.current;
    if (!el) return;
    const fit = () => onHalf(el.clientWidth / 2);
    fit();
    const ro = new ResizeObserver(fit);
    ro.observe(el);
    return () => ro.disconnect();
  }, [onHalf]);

  // The ring being shown: the level the trial was asked at during feedback, the current level otherwise.
  const level = phase === 'feedback' && last ? last.level : state.stair.level;
  const radius = RADII[level];
  const size = letterPx(radiusPx(level, half));
  const spots = trial.angles.map((a) => spotAt(a, radius));
  const probe = spots[trial.probe];
  // The marker: a ring round the spot (in half-width units) and a line from near the dot that stops short of it.
  const spotR = (size / Math.max(1, half)) * 0.7;
  const markEnd = Math.max(0.3, 1 - (spotR + 0.02) / radius);
  const s = won ? summarize(state) : null;
  const widest = s ? Math.max(-1, ...directionsFor(state.mode).map((d) => s.reliable[d] ?? -1)) : -1;
  const dist = (lv: number) => formatDistance(radiusPx(lv, half), setup, screenWidth(), dpr());

  const down = (letter: string) => (e: ReactPointerEvent) => {
    e.preventDefault();
    onAnswer(letter);
  };

  let message = '';
  if (paused) message = 'Paused: this trial starts over';
  else if (phase === 'ask') message = 'Which letter was at the marker?';
  else if (phase === 'feedback' && last) message = last.correct ? `Right: ${last.target}` : `It was ${last.target}`;
  else if (phase === 'fix' || phase === 'flash' || phase === 'mask') message = 'Eyes on the dot';

  return (
    <div className={`rr-board${won ? ' is-won' : ''}`}>
      <div className="rr-progress" aria-hidden>
        <span style={{ '--p': state.records.length / state.total } as CSSProperties} />
      </div>
      <div ref={fieldRef} className={`rr-field${paused ? ' is-paused' : ''}`} role="img" aria-label="Letters in a ring around a dot">
        <svg className="rr-svg" viewBox="-1 -1 2 2" aria-hidden>
          {phase === 'ask' && (
            <>
              <circle className="rr-guide" r={radius} />
              <line className="rr-marker" x1={probe.x * 0.18} y1={probe.y * 0.18} x2={probe.x * markEnd} y2={probe.y * markEnd} />
              <circle className="rr-spot" cx={probe.x} cy={probe.y} r={spotR} />
            </>
          )}
          {won && widest >= 0 && <circle className="rr-win-ring" r={RADII[widest]} pathLength={1} />}
        </svg>
        {started && !won && <span className="rr-dot" aria-hidden />}
        {phase === 'flash' && trial.letters.map((l, i) => <FieldLetter key={i} x={spots[i].x} y={spots[i].y} size={size}>{l}</FieldLetter>)}
        {phase === 'mask' && spots.map((p, i) => <FieldLetter key={i} x={p.x} y={p.y} size={size} className="is-mask">{MASK_CHAR}</FieldLetter>)}
        {phase === 'feedback' &&
          last &&
          trial.letters.map((l, i) => (
            <FieldLetter key={i} x={spots[i].x} y={spots[i].y} size={size} className={i === trial.probe ? (last.correct ? 'is-right' : 'is-wrong') : 'is-dim'}>
              {l}
            </FieldLetter>
          ))}
        {won &&
          widest >= 0 &&
          trial.angles.map((a, i) => {
            const p = spotAt(a, RADII[widest]);
            return (
              <FieldLetter key={i} x={p.x} y={p.y} size={letterPx(radiusPx(widest, half))} className="is-win" style={{ '--i': i } as CSSProperties}>
                {trial.letters[i]}
              </FieldLetter>
            );
          })}
        {!started && (
          <div className="rr-overlay">
            <span>Keep your eyes on the dot. Letters flash in a ring around it, too fast to look at; then a marker points to one spot. Which letter was there?</span>
            <span className="muted small">{setup ? 'Distances show in degrees of viewing angle.' : 'Tip: do the viewing setup in Settings to see distances in degrees.'}</span>
          </div>
        )}
        {won && s && (
          <div className={`rr-done${widest >= 0 && RADII[widest] < 0.3 ? ' is-top' : ''}`}>
            <strong>Done!</strong>
            <span className="small">{s.accuracy}% right</span>
          </div>
        )}
      </div>
      <div className="rr-status" aria-live="polite">
        {!won && message}
      </div>
      {won && s ? (
        <div className="rr-results">
          <span className="muted small">Widest ring read reliably</span>
          <ul>
            {directionsFor(state.mode).map((d) => (
              <li key={d}>
                <span>{DIR_LABEL[d]}</span>
                <strong>{s.reliable[d] == null ? '—' : dist(s.reliable[d]!)}</strong>
              </li>
            ))}
          </ul>
        </div>
      ) : (
        <div className="rr-choices" role="group" aria-label="Answer">
          {/* The choices only show once the marker is up, so they give nothing away during the flash. */}
          {trial.choices.map((c, i) =>
            phase === 'ask' && !paused ? (
              <button key={c} type="button" className="btn rr-choice" onPointerDown={down(c)} onKeyDown={(e) => (e.key === 'Enter' || e.key === ' ') && (e.preventDefault(), onAnswer(c))}>
                {c}
              </button>
            ) : (
              <span key={`blank-${i}`} className="btn rr-choice is-blank" aria-hidden />
            ),
          )}
        </div>
      )}
      <p className="rr-hint muted small">Tap a letter or type it. Two right in a row widen the ring; a miss brings it closer.</p>
    </div>
  );
}
