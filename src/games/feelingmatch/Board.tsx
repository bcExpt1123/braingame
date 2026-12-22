import type { CSSProperties } from 'react';
import { EmotionFace } from './EmotionFace';
import { summarize, type FeelingMatchState, type Pick, type Round } from './engine';

export type Phase = 'lead' | 'show' | 'blank' | 'pick' | 'feedback' | 'done';

interface Props {
  state: FeelingMatchState;
  /** The round on screen (the last one stays up at the end). */
  round: Round | undefined;
  /** The pick just made, shown during feedback and at the end. */
  last: Pick | null;
  phase: Phase;
  started: boolean;
  won: boolean;
  onPick: (index: number) => void;
}

function statusText({ state, last, phase, started, won }: Props): string {
  if (won) {
    const s = summarize(state.picks);
    return `Done! ${s.correct}/${s.rounds} feelings matched`;
  }
  if (!started) return 'Press Start';
  if (phase === 'lead') return 'Get ready…';
  if (phase === 'show' || phase === 'blank') return 'How does this person feel?';
  if (phase === 'pick') return 'Who feels the same?';
  if (last) return last.correct ? `✓ Yes, ${last.expected}` : `✗ That one is ${last.said}. The face was ${last.expected}.`;
  return '';
}

export function Board(props: Props) {
  const { state, round, last, phase, started, won, onPick } = props;
  const roundNo = last ? last.round : Math.min(state.picks.length + 1, state.rounds.length);
  const answered = phase === 'feedback' || phase === 'done' || won;
  const showChoices = started && round && (phase === 'pick' || answered);
  const cols = round?.choices.length === 4 ? 2 : 3;
  const s = summarize(state.picks);
  return (
    <div className={`fm-board${won ? ' is-won' : ''}`}>
      <div className="fm-top">
        <span className="qm-chip">
          Round {roundNo}/{state.rounds.length}
        </span>
        <span className="qm-chip">✓ {s.correct}</span>
      </div>
      <p className={`fm-status${phase === 'feedback' && last ? (last.correct ? ' is-ok' : ' is-bad') : ''}`} aria-live="polite">
        {statusText(props)}
      </p>
      <div className="fm-stage">
        {started && round && phase === 'show' && (
          <div className="fm-target">
            <EmotionFace person={round.target.person} expression={round.target.expression} id="fm-target" label="The face to match" />
          </div>
        )}
        {(!started || phase === 'lead' || phase === 'blank') && !won && (
          <span className="fm-blank" aria-hidden>
            {phase === 'blank' ? '' : '?'}
          </span>
        )}
        {showChoices && (
          <div className="fm-choices" style={{ '--cols': cols } as CSSProperties} role="group" aria-label="Faces to choose from">
            {round.choices.map((c, i) => {
              const mark = answered && last ? (i === last.answer ? ' is-answer' : i === last.picked ? ' is-wrong' : '') : '';
              return (
                <button
                  key={`${roundNo}-${i}`}
                  type="button"
                  className={`fm-pick${mark}`}
                  style={{ '--i': i } as CSSProperties}
                  aria-disabled={answered}
                  aria-label={`Face ${i + 1}${answered ? `, ${c.expression}` : ''}`}
                  onClick={() => onPick(i)}
                >
                  <EmotionFace person={c.person} expression={c.expression} id={`fm-${roundNo}-${i}`} />
                  <span className="fm-num" aria-hidden>
                    {i + 1}
                  </span>
                  <span className="fm-name" aria-hidden>
                    {answered ? c.expression : ' '}
                  </span>
                </button>
              );
            })}
          </div>
        )}
      </div>
      {won ? (
        <>
          <dl className="fm-summary">
            {s.byExpression.map((r) => (
              <div key={r.expression} className={r.correct === r.total ? 'is-full' : undefined}>
                <dt>{r.expression}</dt>
                <dd>
                  {r.correct}/{r.total}
                </dd>
              </div>
            ))}
          </dl>
          {s.mixUp && <p className="fm-hint muted small">Most mixed up: {s.mixUp}</p>}
        </>
      ) : (
        <p className="fm-hint muted small">Tap the face with the same expression, or press its number key. It is always a different person.</p>
      )}
    </div>
  );
}
