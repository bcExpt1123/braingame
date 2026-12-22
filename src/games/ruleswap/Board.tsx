import type { CSSProperties } from 'react';
import type { Answer, Color, RuleSwapSummary, Shape, Tile, Trial } from './engine';

export const FILL: Record<Color, string> = { red: '#e0473a', blue: '#3f6fe0', green: '#1f9e6e', yellow: '#e8b51c' };
const PATH: Record<Shape, string> = {
  circle: 'M20 6a14 14 0 1 0 0.01 0Z',
  square: 'M7 7h26v26H7Z',
  triangle: 'M20 5L36 33H4Z',
  star: 'M20 3l4.9 10.6 11.6 1.3-8.6 7.9 2.4 11.4L20 28.4 9.7 34.2l2.4-11.4-8.6-7.9 11.6-1.3Z',
};

export function TileGlyph({ tile, size = 72 }: { tile: Tile; size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 40 40" aria-label={`${tile.color} ${tile.shape}`} role="img">
      <path d={PATH[tile.shape]} fill={FILL[tile.color]} stroke="rgb(0 0 0 / .2)" strokeWidth="1" />
    </svg>
  );
}

interface Props {
  trial: Trial | null;
  n: number;
  trials: number;
  cueHidden: boolean;
  /** Feedback for the last answer, or null. */
  feedback: Answer | null;
  playing: boolean;
  started: boolean;
  answers: readonly Answer[];
  summary: RuleSwapSummary | null;
  onPick: (i: 0 | 1) => void;
}

export function Board({ trial, n, trials, cueHidden, feedback, playing, started, answers, summary, onPick }: Props) {
  const won = summary != null;
  const rule = trial?.rule;
  const showCue = trial && !cueHidden;
  return (
    <div className={`rs-board${won ? ' is-won' : ''}`}>
      <div className="rs-top">
        <span className="rs-chip">Trial {Math.min(n, trials)} / {trials}</span>
        <span className="rs-chip">{answers.filter((a) => a.correct).length} right</span>
      </div>
      <div className="rs-stage">
        <div className={`rs-cue${showCue ? ` is-${rule}` : ''}${cueHidden && trial ? ' is-hidden' : ''}`} key={trial ? `${n}-${rule}` : 'none'}>
          {won && summary ? (
            <span>
              {summary.correct} / {summary.trials} · switch cost {summary.switchCostMs} ms
            </span>
          ) : !trial ? (
            <span>{started ? '\u00a0' : 'Press Start'}</span>
          ) : cueHidden ? (
            <span>Match by … ?</span>
          ) : (
            <span>
              Match by <strong>{rule === 'shape' ? 'SHAPE' : 'COLOR'}</strong>
            </span>
          )}
        </div>
        <div className={`rs-target${feedback ? (feedback.correct ? ' is-right' : ' is-wrong') : ''}`}>
          {trial && <TileGlyph tile={trial.target} size={96} />}
        </div>
        <div className="rs-choices" role="group" aria-label="Choices">
          {[0, 1].map((i) => {
            const tile = trial?.choices[i as 0 | 1];
            const mark = feedback && trial ? (i === trial.answer ? ' is-answer' : feedback.picked === i ? ' is-wrong' : '') : '';
            return (
              <button
                key={i}
                type="button"
                className={`rs-choice${mark}`}
                disabled={!playing || !trial || feedback != null}
                aria-label={tile ? `${i === 0 ? 'Left' : 'Right'}: ${tile.color} ${tile.shape}` : i === 0 ? 'Left' : 'Right'}
                onPointerDown={(e) => {
                  if (e.button !== 0) return;
                  e.preventDefault();
                  onPick(i as 0 | 1);
                }}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' || e.key === ' ') {
                    e.preventDefault();
                    onPick(i as 0 | 1);
                  }
                }}
              >
                {tile && <TileGlyph tile={tile} />}
                <span className="rs-key">{i === 0 ? '←' : '→'}</span>
              </button>
            );
          })}
        </div>
      </div>
      <div className="rs-strip" aria-hidden>
        {answers.map((a, i) => (
          <span key={i} className={`${a.correct ? 'is-correct' : 'is-wrong'}${a.switched ? ' is-switch' : ''}`} style={{ '--i': i } as CSSProperties} />
        ))}
      </div>
      <p className="rs-hint muted small">
        {cueHidden ? 'The rule is hidden: work it out from the feedback. It changes now and then.' : 'Follow the cue: same shape or same color.'} ← / → or tap. Tall marks are switch trials.
      </p>
    </div>
  );
}
