import type { CSSProperties } from 'react';
import { distractorSpots, SPOT_NAMES, SPOTS, SYMBOLS, type Answer, type SymbolId, type Trial, type WideSummary } from './engine';
import { Star, SymbolGlyph, SymbolIcon } from './Glyphs';

export type Phase = 'idle' | 'fix' | 'flash' | 'mask' | 'symbol' | 'spot' | 'feedback' | 'done';

/** Ring radii in the −50…50 board; the target is always on the outer ring. */
export const RINGS = [17, 29, 41];

export function spotXY(ring: number, spot: number): { x: number; y: number } {
  const a = -Math.PI / 2 + (spot * 2 * Math.PI) / SPOTS;
  return { x: RINGS[ring] * Math.cos(a), y: RINGS[ring] * Math.sin(a) };
}

interface Props {
  phase: Phase;
  trial: Trial;
  n: number;
  trials: number;
  distractors: boolean;
  mask: string;
  saidSymbol: SymbolId | null;
  last: Answer | null;
  answers: readonly Answer[];
  summary: WideSummary | null;
  onSymbol: (s: SymbolId) => void;
  onSpot: (spot: number) => void;
}

export function Board({ phase, trial, n, trials, distractors, mask, saidSymbol, last, answers, summary, onSymbol, onSpot }: Props) {
  const won = phase === 'done';
  const show = phase === 'flash';
  const fb = phase === 'feedback' && last ? last : null;
  let prompt;
  if (phase === 'idle') prompt = <>Press <strong>Start</strong>. Keep your eyes on the middle.</>;
  else if (phase === 'symbol') prompt = <>Which symbol was in the <strong>middle</strong>?</>;
  else if (phase === 'spot') prompt = <>Where was the <strong>star</strong>?</>;
  else if (fb) prompt = fb.correct ? <span className="wv-ok">Both right</span> : <span className="wv-bad">{fb.symbolRight ? 'Symbol right, ' : 'Symbol wrong, '}{fb.spotRight ? 'spot right' : 'spot wrong'}</span>;
  else if (won && summary) prompt = <span className="wv-ok">{summary.correct} of {summary.trials} fully right · settled near {summary.thresholdMs} ms</span>;
  else prompt = <span className="muted">Eyes on the middle…</span>;

  return (
    <div className={`wv-board${won ? ' is-won' : ''}`}>
      <div className="wv-top">
        <span className="wv-chip">Trial {Math.min(n, trials)} / {trials}</span>
        <span className="wv-chip">Flash {trial.flashMs} ms</span>
      </div>
      <div className="wv-field">
        <svg viewBox="-50 -50 100 100" role="img" aria-label="Viewing field">
          <circle className="wv-disc" r="49" />
          {[0, 1, 2].map((r) => (
            <circle key={r} className="wv-ring" r={RINGS[r]} />
          ))}
          {(phase === 'fix' || phase === 'idle' || phase === 'symbol' || phase === 'spot') && <circle className="wv-fix" r="1.4" />}
          {show && (
            <g>
              {distractors &&
                distractorSpots(trial.spot).map(({ ring, spot }) => {
                  const p = spotXY(ring, spot);
                  return <path key={`${ring}-${spot}`} className="wv-distractor" d={`M${p.x} ${p.y - 3.6} L${p.x + 3.6} ${p.y + 2.8} L${p.x - 3.6} ${p.y + 2.8} Z`} />;
                })}
              <SymbolGlyph id={trial.symbol} />
              <Star {...spotXY(2, trial.spot)} />
            </g>
          )}
          {phase === 'mask' && <path className="wv-mask" d={mask} />}
          {(phase === 'spot' || fb) &&
            Array.from({ length: SPOTS }, (_, s) => {
              const p = spotXY(2, s);
              const cls = fb ? (s === fb.spot ? ' is-answer' : s === fb.saidSpot ? ' is-wrong' : '') : '';
              return (
                <g
                  key={s}
                  className={`wv-spot${cls}`}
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
                  <circle cx={p.x} cy={p.y} r="6" />
                  {fb && s === fb.spot ? <Star x={p.x} y={p.y} r={4} className="wv-target" /> : <text x={p.x} y={p.y + 1.6}>{s + 1}</text>}
                </g>
              );
            })}
          {fb && <SymbolGlyph id={fb.symbol} className={fb.symbolRight ? 'wv-symbol is-right' : 'wv-symbol is-wrong'} />}
        </svg>
      </div>
      <p className="wv-prompt" aria-live="polite">{prompt}</p>
      <div className="wv-symbols" role="group" aria-label="Center symbol">
        {SYMBOLS.map((s, i) => (
          <button key={s} type="button" className={`wv-symbol-btn${saidSymbol === s ? ' is-picked' : ''}`} disabled={phase !== 'symbol'} aria-label={`${s} (key ${i + 1})`} onClick={() => onSymbol(s)}>
            <SymbolIcon id={s} />
          </button>
        ))}
      </div>
      <div className="wv-strip" aria-hidden>
        {answers.map((a, i) => (
          <span key={i} className={a.correct ? 'is-correct' : 'is-wrong'} style={{ '--i': i } as CSSProperties} />
        ))}
      </div>
      <p className="wv-hint muted small">Keys: 1–4 for the symbol, then 1–8 for the spot (clockwise from the top).</p>
    </div>
  );
}
