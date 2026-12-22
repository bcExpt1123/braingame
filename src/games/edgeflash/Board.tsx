import type { CSSProperties } from 'react';
import { SPOT_XY, type Answer, type EdgeFlashSummary, type Trial } from './engine';
import { CARD_H, CARD_W, CardFace } from './Glyphs';

export type Phase = 'idle' | 'fix' | 'flash' | 'mask' | 'pick' | 'feedback' | 'done';

interface Props {
  phase: Phase;
  trial: Trial;
  n: number;
  trials: number;
  masks: string[];
  picked: number[];
  last: Answer | null;
  answers: readonly Answer[];
  summary: EdgeFlashSummary | null;
  onPick: (i: number) => void;
}

export function Board({ phase, trial, n, trials, masks, picked, last, answers, summary, onPick }: Props) {
  const won = phase === 'done';
  const fb = phase === 'feedback' && last ? last : null;
  let prompt;
  if (phase === 'idle') prompt = <>Press <strong>Start</strong>. Keep your eyes on the dot in the middle.</>;
  else if (phase === 'pick') prompt = <>Tap the <strong>two cards that matched</strong> ({picked.length} / 2).</>;
  else if (fb) prompt = fb.correct ? <span className="ef-ok">Pair found</span> : <span className="ef-bad">{fb.hits === 1 ? 'One of two' : 'Not the pair'}: here it was</span>;
  else if (won && summary)
    prompt = (
      <span className="ef-ok">
        {summary.correct} of {summary.trials} pairs · final flash {summary.finalMs} ms
      </span>
    );
  else prompt = <span className="muted">Eyes on the dot…</span>;

  return (
    <div className={`ef-board${won ? ' is-won' : ''}`}>
      <div className="ef-top">
        <span className="ef-chip">Trial {Math.min(n, trials)} / {trials}</span>
        <span className="ef-chip">Flash {trial.flashMs} ms</span>
      </div>
      <div className="ef-field">
        <svg viewBox="-60 -40 120 80" role="img" aria-label="Viewing field">
          <rect className="ef-bg" x="-59.5" y="-39.5" width="119" height="79" rx="5" />
          {SPOT_XY.map((p, i) => (
            <rect key={i} className="ef-slot" x={p.x - CARD_W / 2} y={p.y - CARD_H / 2} width={CARD_W} height={CARD_H} rx="1.8" />
          ))}
          {phase !== 'mask' && <circle className="ef-fix" r="1.2" />}
          {phase === 'flash' && trial.cards.map((c, i) => <CardFace key={i} {...SPOT_XY[c.spot]} id={c.symbol} />)}
          {phase === 'mask' &&
            trial.cards.map((c, i) => {
              const p = SPOT_XY[c.spot];
              return (
                <g key={i} transform={`translate(${p.x} ${p.y})`}>
                  <rect className="ef-mask-card" x={-CARD_W / 2} y={-CARD_H / 2} width={CARD_W} height={CARD_H} rx="1.8" />
                  <path className="ef-mask" d={masks[i]} />
                </g>
              );
            })}
          {phase === 'pick' &&
            trial.cards.map((c, i) => {
              const p = SPOT_XY[c.spot];
              const on = picked.includes(i);
              return (
                <g
                  key={i}
                  className={`ef-back${on ? ' is-picked' : ''}`}
                  transform={`translate(${p.x} ${p.y})`}
                  role="button"
                  tabIndex={0}
                  aria-pressed={on}
                  aria-label={`Card ${i + 1} (key ${i + 1})`}
                  onPointerDown={(e) => {
                    if (e.button !== 0) return;
                    e.preventDefault();
                    onPick(i);
                  }}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' || e.key === ' ') {
                      e.preventDefault();
                      onPick(i);
                    }
                  }}
                >
                  <rect x={-CARD_W / 2} y={-CARD_H / 2} width={CARD_W} height={CARD_H} rx="1.8" />
                  <text y="1.8">{i + 1}</text>
                </g>
              );
            })}
          {fb &&
            trial.cards.map((c, i) => {
              const inPair = fb.pair.includes(i);
              const cls = inPair ? 'is-pair' : fb.picked.includes(i) ? 'is-wrong' : 'is-dim';
              return <CardFace key={i} {...SPOT_XY[c.spot]} id={c.symbol} className={cls} />;
            })}
        </svg>
      </div>
      <p className="ef-prompt" aria-live="polite">{prompt}</p>
      <div className="ef-strip" aria-hidden>
        {answers.map((a, i) => (
          <span key={i} className={a.correct ? 'is-correct' : a.hits ? 'is-half' : 'is-wrong'} style={{ '--i': i, '--h': `${Math.max(4, 24 - a.flashMs / 40)}px` } as CSSProperties} />
        ))}
      </div>
      <p className="ef-hint muted small">After the flash, tap two cards or press their numbers (cards are numbered clockwise from the top left).</p>
    </div>
  );
}
