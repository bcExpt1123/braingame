import { useEffect, useRef, type CSSProperties, type PointerEvent as ReactPointerEvent } from 'react';
import { FieldLetter } from '../ringreader/Letters';
import { letterPx, MASK_CHAR } from '../ringreader/letters';
import type { Phase } from './TightLettersGame';
import { letterXs, SPACINGS, spacingLabel, summarize, type Side, type TightState, type Trial, type TrialRecord } from './engine';
import type { SideMode } from './settings';

interface Props {
  state: TightState;
  trial: Trial;
  phase: Phase;
  last: TrialRecord | null;
  half: number;
  distance: number;
  sideMode: SideMode;
  distanceText: string;
  started: boolean;
  paused: boolean;
  won: boolean;
  onHalf: (half: number) => void;
  onAnswer: (letter: string) => void;
}

export function Board({ state, trial, phase, last, half, distance, sideMode, distanceText, started, paused, won, onHalf, onAnswer }: Props) {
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

  const size = letterPx(distance * half);
  const level = phase === 'feedback' && last ? last.level : state.stairs[trial.side].level;
  const xs = letterXs(trial.side, distance, SPACINGS[level], size, half);
  const s = won ? summarize(state) : null;
  const sides: Side[] = sideMode === 'both' ? ['left', 'right'] : [sideMode];

  const down = (letter: string) => (e: ReactPointerEvent) => {
    e.preventDefault();
    onAnswer(letter);
  };

  let message = '';
  if (paused) message = 'Paused: this trial starts over';
  else if (phase === 'ask') message = 'Which letter was in the middle?';
  else if (phase === 'feedback' && last) message = last.correct ? `Right: ${last.target}` : last.flanker ? `That was an outer letter; the middle was ${last.target}` : `It was ${last.target}`;
  else if (phase === 'fix' || phase === 'flash' || phase === 'mask') message = 'Eyes on the dot';

  return (
    <div className={`tl-board${won ? ' is-won' : ''}`}>
      <div className="tl-progress" aria-hidden>
        <span style={{ '--p': state.records.length / state.sides.length } as CSSProperties} />
      </div>
      <div ref={fieldRef} className={`tl-field${paused ? ' is-paused' : ''}`} role="img" aria-label="Three letters flash to one side of a dot">
        {started && !won && <span className="tl-dot" aria-hidden />}
        {phase === 'flash' && trial.letters.map((l, i) => <FieldLetter key={i} x={xs[i]} y={0} size={size}>{l}</FieldLetter>)}
        {phase === 'mask' && xs.map((x, i) => <FieldLetter key={i} x={x} y={0} size={size} className="is-mask">{MASK_CHAR}</FieldLetter>)}
        {phase === 'ask' && <span className="tl-marker" style={{ left: `${50 + xs[1] * 50}%`, '--h': `${size}px` } as CSSProperties} aria-hidden />}
        {phase === 'feedback' &&
          last &&
          trial.letters.map((l, i) => (
            <FieldLetter key={i} x={xs[i]} y={0} size={size} className={i === 1 ? (last.correct ? 'is-right' : 'is-wrong') : last.answer === l ? 'is-picked' : 'is-dim'}>
              {l}
            </FieldLetter>
          ))}
        {won &&
          s &&
          sides.map((sd) => {
            const lv = s.tightest[sd];
            if (lv == null) return null;
            const p = letterXs(sd, distance, SPACINGS[lv], size, half);
            return trial.letters.map((l, i) => (
              <FieldLetter key={`${sd}${i}`} x={p[i]} y={0} size={size} className="is-win" style={{ '--i': i + (sd === 'right' ? 3 : 0) } as CSSProperties}>
                {l}
              </FieldLetter>
            ));
          })}
        {!started && (
          <div className="tl-overlay">
            <span>Keep your eyes on the dot. Three letters flash off to one side: name the middle one.</span>
            <span className="muted small">The middle letter sits {distanceText} from the dot.</span>
          </div>
        )}
        {won && s && (
          <div className="tl-done">
            <strong>Done!</strong>
            <span className="small">
              {s.accuracy}% right{s.flankerErrors ? ` · ${s.flankerErrors} outer-letter mix-ups` : ''}
            </span>
          </div>
        )}
      </div>
      <div className="tl-status" aria-live="polite">
        {!won && message}
      </div>
      {won && s ? (
        <div className="tl-results">
          <span className="muted small">Tightest spacing read reliably (letter widths, centre to centre)</span>
          <ul>
            {sides.map((sd) => (
              <li key={sd}>
                <span>{sd === 'left' ? 'Left' : 'Right'}</span>
                <strong>{s.tightest[sd] == null ? '—' : spacingLabel(s.tightest[sd]!)}</strong>
              </li>
            ))}
          </ul>
        </div>
      ) : (
        <div className="tl-choices" role="group" aria-label="Answer">
          {/* The choices only show once asked, so they give nothing away during the flash. */}
          {trial.choices.map((c, i) =>
            phase === 'ask' && !paused ? (
              <button key={c} type="button" className="btn tl-choice" onPointerDown={down(c)} onKeyDown={(e) => (e.key === 'Enter' || e.key === ' ') && (e.preventDefault(), onAnswer(c))}>
                {c}
              </button>
            ) : (
              <span key={`blank-${i}`} className="btn tl-choice is-blank" aria-hidden />
            ),
          )}
        </div>
      )}
      <p className="tl-hint muted small">Tap a letter or type it. Two right in a row on a side squeeze that side’s letters closer; a miss spreads them out.</p>
    </div>
  );
}
