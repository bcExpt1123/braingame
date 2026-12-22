import type { CSSProperties } from 'react';
import { EDGE_XY, SPOT_NAMES, SPOTS, VEHICLES, type Answer, type CenterEdgeSummary, type Trial, type VehicleId } from './engine';
import { Decoy, Sign, Vehicle, VehicleIcon } from './Glyphs';

export type Phase = 'idle' | 'fix' | 'flash' | 'mask' | 'vehicle' | 'spot' | 'feedback' | 'done';

interface Props {
  phase: Phase;
  trial: Trial;
  n: number;
  trials: number;
  mask: string;
  saidVehicle: VehicleId | null;
  last: Answer | null;
  answers: readonly Answer[];
  summary: CenterEdgeSummary | null;
  onVehicle: (v: VehicleId) => void;
  onSpot: (spot: number) => void;
}

export function Board({ phase, trial, n, trials, mask, saidVehicle, last, answers, summary, onVehicle, onSpot }: Props) {
  const won = phase === 'done';
  const fb = phase === 'feedback' && last ? last : null;
  let prompt;
  if (phase === 'idle') prompt = <>Press <strong>Start</strong>. Keep your eyes on the cross in the middle.</>;
  else if (phase === 'vehicle') prompt = <>Which vehicle was in the <strong>middle</strong>?</>;
  else if (phase === 'spot') prompt = <>Where was the <strong>sign</strong>?</>;
  else if (fb)
    prompt = fb.correct ? (
      <span className="ce-ok">Both right</span>
    ) : (
      <span className="ce-bad">
        {fb.vehicleRight ? 'Vehicle right, ' : `It was the ${VEHICLES[fb.vehicle]}, `}
        {fb.spotRight ? 'sign right' : 'sign wrong'}
      </span>
    );
  else if (won && summary)
    prompt = (
      <span className="ce-ok">
        {summary.correct} of {summary.trials} fully right · final flash {summary.finalMs} ms · threshold {summary.thresholdMs} ms
      </span>
    );
  else prompt = <span className="muted">Eyes on the cross…</span>;

  return (
    <div className={`ce-board${won ? ' is-won' : ''}`}>
      <div className="ce-top">
        <span className="ce-chip">Trial {Math.min(n, trials)} / {trials}</span>
        <span className="ce-chip">Flash {trial.flashMs} ms</span>
      </div>
      <div className="ce-field">
        <svg viewBox="-60 -45 120 90" role="img" aria-label="Viewing field">
          <rect className="ce-bg" x="-59.5" y="-44.5" width="119" height="89" rx="6" />
          <path className="ce-lane" d="M-56 12H56" />
          {(phase === 'idle' || phase === 'fix' || phase === 'vehicle' || phase === 'spot') && <path className="ce-fix" d="M-2 0H2M0 -2V2" />}
          {phase === 'flash' && (
            <g>
              {trial.distractors.map((d, i) => (
                <Decoy key={i} {...d} />
              ))}
              <Vehicle id={trial.vehicle} />
              <Sign {...EDGE_XY[trial.spot]} />
            </g>
          )}
          {phase === 'mask' && <path className="ce-mask" d={mask} />}
          {(phase === 'spot' || fb) &&
            Array.from({ length: SPOTS }, (_, s) => {
              const p = EDGE_XY[s];
              const cls = fb ? (s === fb.spot ? ' is-answer' : s === fb.saidSpot ? ' is-wrong' : '') : '';
              return (
                <g
                  key={s}
                  className={`ce-spot${cls}`}
                  role="button"
                  tabIndex={phase === 'spot' ? 0 : -1}
                  aria-label={`${SPOT_NAMES[s]} (key ${s + 1})`}
                  onPointerDown={(e) => {
                    if (e.button !== 0) return;
                    e.preventDefault();
                    onSpot(s);
                  }}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' || e.key === ' ') {
                      e.preventDefault();
                      onSpot(s);
                    }
                  }}
                >
                  <circle cx={p.x} cy={p.y} r="6.5" />
                  {fb && s === fb.spot ? <Sign x={p.x} y={p.y} r={3.6} /> : <text x={p.x} y={p.y + 1.7}>{s + 1}</text>}
                </g>
              );
            })}
          {fb && <Vehicle id={fb.vehicle} className={`ce-vehicle ${fb.vehicleRight ? 'is-right' : 'is-wrong'}`} />}
        </svg>
      </div>
      <p className="ce-prompt" aria-live="polite">{prompt}</p>
      <div className="ce-choices" role="group" aria-label="Center vehicle">
        {VEHICLES.map((name, i) => (
          <button
            key={name}
            type="button"
            className={`ce-choice${saidVehicle === i ? ' is-picked' : ''}`}
            disabled={phase !== 'vehicle'}
            aria-label={`${name} (key ${i === 0 ? '1 or ←' : '2 or →'})`}
            onClick={() => onVehicle(i as VehicleId)}
          >
            <VehicleIcon id={i as VehicleId} />
            <span>{name}</span>
          </button>
        ))}
      </div>
      <div className="ce-strip" aria-hidden>
        {answers.map((a, i) => (
          <span key={i} className={a.correct ? 'is-correct' : 'is-wrong'} style={{ '--i': i, '--h': `${Math.max(4, 22 - a.flashMs / 25)}px` } as CSSProperties} title={`${a.flashMs} ms`} />
        ))}
      </div>
      <p className="ce-hint muted small">Keys: 1 / ← sedan, 2 / → hatchback; then 1–8 for the sign, clockwise from the top left.</p>
    </div>
  );
}
