import type { CSSProperties, ReactNode } from 'react';
import { ITEM_NAMES, PLURAL, type Answer, type Move, type Round, type PantrySummary } from './engine';
import { ItemIcon } from './Items';

export type Phase = 'idle' | 'ready' | 'moves' | 'ask' | 'feedback' | 'done';

interface Props {
  phase: Phase;
  round: Round;
  roundNo: number;
  rounds: number;
  /** The move on screen during 'moves', with a key so the same move twice still animates. */
  move: Move | null;
  moveKey: number;
  last: Answer | null;
  answers: readonly Answer[];
  summary: PantrySummary | null;
  onAnswer: (n: number) => void;
}

const DIGITS = [1, 2, 3, 4, 5, 6, 7, 8, 9, 0];

export function Board({ phase, round, roundNo, rounds, move, moveKey, last, answers, summary, onAnswer }: Props) {
  const open = phase === 'feedback' || phase === 'done';
  const won = phase === 'done';
  let caption: ReactNode = null;
  if (phase === 'idle') caption = <>Press <strong>Start</strong>. Keep count of what goes in and out.</>;
  else if (phase === 'ready') caption = <>Round {roundNo} of {rounds}: the box is empty.</>;
  else if (phase === 'moves' && move)
    caption = (
      <span key={moveKey} className={`pc-move-label ${move.delta > 0 ? 'is-in' : 'is-out'}`}>
        {move.delta > 0 ? '+ ' : '− '}
        {ITEM_NAMES[move.item]} {move.delta > 0 ? 'in' : 'out'}
      </span>
    );
  else if (phase === 'ask')
    caption = (
      <>
        How many <strong>{PLURAL[round.asked]}</strong> are in the box?
      </>
    );
  else if (phase === 'feedback' && last)
    caption = last.correct ? (
      <span className="pc-verdict is-right">Right: {last.actual}</span>
    ) : (
      <span className="pc-verdict is-wrong">
        You said {last.said}, there {last.actual === 1 ? 'is' : 'are'} {last.actual}
      </span>
    );
  else if (won && summary)
    caption = (
      <span className="pc-verdict is-right">
        {summary.correct} of {summary.rounds} right · {summary.accuracy}%
      </span>
    );

  return (
    <div className={`pc-board${won ? ' is-won' : ''}`}>
      <div className="pc-top">
        <span className="pc-chip">
          Round {Math.min(roundNo, rounds)} / {rounds}
        </span>
        <span className="pc-legend" aria-label="Items this round">
          {round.items.map((it) => (
            <span key={it} className={`pc-legend-item${phase === 'ask' && it === round.asked ? ' is-asked' : ''}`} title={ITEM_NAMES[it]}>
              <ItemIcon item={it} size={22} />
            </span>
          ))}
        </span>
      </div>
      <div className="pc-stage">
        <div className="pc-air">
          {phase === 'moves' && move && (
            <span key={moveKey} className={`pc-flyer ${move.delta > 0 ? 'is-in' : 'is-out'}`}>
              <ItemIcon item={move.item} size={56} />
            </span>
          )}
          {phase === 'ask' && (
            <span className="pc-asked">
              <ItemIcon item={round.asked} size={56} />
            </span>
          )}
        </div>
        <div className={`pc-box${open ? ' is-open' : ''}`}>
          <div className="pc-lid" />
          <div className="pc-crate">
            {open ? (
              <div className="pc-contents">
                {round.items.map((it) => (
                  <span key={it} className={`pc-count${it === round.asked ? ' is-asked' : ''}`}>
                    <ItemIcon item={it} size={26} />
                    <b>×{round.counts[it]}</b>
                  </span>
                ))}
              </div>
            ) : (
              <span className="pc-slot" />
            )}
          </div>
        </div>
        <p className="pc-caption" aria-live="polite">
          {caption}
        </p>
      </div>
      <div className="pc-pad" role="group" aria-label="How many?">
        {DIGITS.map((d) => (
          <button key={d} type="button" className="pc-key" disabled={phase !== 'ask'} onClick={() => onAnswer(d)}>
            {d}
          </button>
        ))}
      </div>
      <div className="pc-strip" aria-hidden>
        {answers.map((a, i) => (
          <span key={i} className={a.correct ? 'is-correct' : 'is-wrong'} style={{ '--i': i } as CSSProperties} />
        ))}
      </div>
      <p className="pc-hint muted small">Number keys 0–9 answer.</p>
    </div>
  );
}
