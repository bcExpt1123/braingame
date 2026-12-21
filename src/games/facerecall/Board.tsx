import type { CSSProperties } from 'react';
import { summarize, VARIATION_TEXT, VARIATIONS, type FaceRecallState, type Pick, type Round } from './engine';
import { FaceSvg } from './FaceSvg';

export type Phase = 'lead' | 'study' | 'delay' | 'pick' | 'feedback' | 'done';

interface Props {
  state: FaceRecallState;
  /** The round on screen (the last one stays up at the end). */
  round: Round | undefined;
  /** The pick just made, shown during feedback and at the end. */
  last: Pick | null;
  phase: Phase;
  started: boolean;
  won: boolean;
  /** 0–1 of the wait left, for the bar. */
  waitLeft: number;
  onPick: (index: number) => void;
}

function statusText({ state, last, phase, started, won }: Props): string {
  if (won) {
    const s = summarize(state.picks);
    return `Done! ${s.correct}/${s.rounds} faces found`;
  }
  if (!started) return 'Press Start';
  if (phase === 'lead') return 'Get ready…';
  if (phase === 'study') return 'Remember this face';
  if (phase === 'delay') return 'Hold it in mind…';
  if (phase === 'pick') return 'Which one did you see?';
  if (last) return last.correct ? '✓ That’s the one' : '✗ Not that one: the face you saw is outlined';
  return '';
}

export function Board(props: Props) {
  const { state, round, last, phase, started, won, waitLeft, onPick } = props;
  const roundNo = last ? last.round : Math.min(state.picks.length + 1, state.rounds.length);
  const showLineup = started && round && (phase === 'pick' || phase === 'feedback' || phase === 'done' || won);
  const cols = round ? (round.lineup.length === 4 ? 2 : 3) : 3;
  const sum = summarize(state.picks);

  return (
    <div className={`fr-board${won ? ' is-won' : ''}`}>
      <div className="fr-top">
        <span className="qm-chip">Round {roundNo}/{state.rounds.length}</span>
        <span className="qm-chip">✓ {sum.correct}</span>
        {round && showLineup && round.variation !== 'none' && <span className="qm-chip">{VARIATION_TEXT[round.variation]}</span>}
      </div>
      <p className={`fr-status${phase === 'feedback' && last ? (last.correct ? ' is-ok' : ' is-bad') : ''}`} aria-live="polite">
        {statusText(props)}
      </p>
      <div className="fr-stage">
        {started && round && phase === 'study' && (
          <div className="fr-study" key={`s${state.picks.length}`}>
            <FaceSvg face={round.target} view={round.studyView} label="The face to remember" />
          </div>
        )}
        {started && phase === 'delay' && (
          <div className="fr-wait" aria-hidden>
            <div className="qm-timebar">
              <span style={{ '--p': waitLeft } as CSSProperties} />
            </div>
          </div>
        )}
        {(!started || phase === 'lead') && <div className="fr-wait fr-blank" aria-hidden>?</div>}
        {showLineup && (
          <div className="fr-lineup" style={{ '--cols': cols } as CSSProperties} role="group" aria-label="Lineup">
            {round.lineup.map((face, i) => {
              const done = phase !== 'pick';
              const mark = done && last ? (i === last.answer ? ' is-answer' : i === last.picked ? ' is-wrong' : '') : '';
              return (
                <button
                  key={`${state.picks.length}-${i}`}
                  type="button"
                  className={`fr-pick${mark}`}
                  style={{ '--i': i } as CSSProperties}
                  aria-disabled={done}
                  aria-label={`Face ${i + 1}`}
                  onClick={() => onPick(i)}
                >
                  <FaceSvg face={face} view={round.lineupView} />
                  <span className="fr-num" aria-hidden>{i + 1}</span>
                </button>
              );
            })}
          </div>
        )}
      </div>
      {won ? (
        <dl className="fr-summary">
          {VARIATIONS.map((v) => (
            <div key={v}>
              <dt>{VARIATION_TEXT[v]}</dt>
              <dd>{sum.byVariation[v]}</dd>
            </div>
          ))}
          <div>
            <dt>median right pick</dt>
            <dd>{sum.correct ? `${sum.medianRtMs} ms` : '—'}</dd>
          </div>
          <div>
            <dt>best streak</dt>
            <dd>{sum.bestStreak}</dd>
          </div>
        </dl>
      ) : (
        <p className="fr-hint muted small">Tap the face you were shown, or press its number key.</p>
      )}
    </div>
  );
}
