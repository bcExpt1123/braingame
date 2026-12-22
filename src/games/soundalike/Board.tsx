import type { CSSProperties } from 'react';
import type { SpeechStatus } from '../listenback/speech';
import { summarize, type Answer, type Side, type SoundAlikeState, type Trial } from './engine';

/** lead: the two choices show; listen: the syllable is spoken, the answer is open; feedback: right or wrong. */
export type Phase = 'lead' | 'listen' | 'feedback' | 'done';

interface Props {
  state: SoundAlikeState;
  /** The trial on screen (the last one stays up at the end). */
  trial: Trial | undefined;
  /** The answer just given, shown during feedback and at the end. */
  last: Answer | null;
  phase: Phase;
  started: boolean;
  won: boolean;
  voice: SpeechStatus;
  /** Goes up each time a syllable is spoken. */
  spoken: number;
  onAnswer: (side: Side) => void;
}

/** An ear drawn from plain curves, with sound waves that ripple in while a syllable is spoken. */
function Ear({ spoken }: { spoken: number }) {
  return (
    <svg className={`sa-ear${spoken ? ' is-hearing' : ''}`} viewBox="0 0 140 100" aria-hidden key={spoken}>
      {[0, 1, 2].map((i) => (
        <path
          key={i}
          className="sa-wave"
          style={{ '--i': i } as CSSProperties}
          d={`M ${14 + i * 16} ${20 + i * 8} Q ${30 + i * 15} 50 ${14 + i * 16} ${80 - i * 8}`}
        />
      ))}
      <path className="sa-lobe" d="M 78 42 C 76 14 122 12 122 44 C 122 62 106 64 104 78 C 102 94 82 92 82 78" />
      <path className="sa-lobe" d="M 90 44 C 90 28 110 28 110 44 C 110 54 98 54 98 64" />
    </svg>
  );
}

function statusText({ last, phase, started, won, voice, state }: Props): string {
  if (won) {
    const s = summarize(state.answers);
    return `Done! ${s.correct}/${s.answered} right`;
  }
  if (!started) return 'Sound on, then press Start';
  if (voice === 'checking') return 'Getting the voice ready…';
  if (phase === 'lead') return 'Listen…';
  if (phase === 'listen') return 'Which one did you hear?';
  if (last) return last.correct ? `✓ Yes, “${last.heard}”` : `✗ It was “${last.heard}”`;
  return '';
}

export function Board(props: Props) {
  const { state, trial, last, phase, started, won, voice, spoken, onAnswer } = props;
  const playing = started && !won;
  const showing = playing && trial && voice === 'ready';
  const feedback = phase === 'feedback' && last;
  const s = won ? summarize(state.answers) : null;
  return (
    <div className={`sa-board${won ? ' is-won' : ''}`}>
      <div className="qm-timebar" aria-hidden>
        <span style={{ '--p': state.answers.length / state.trials.length } as CSSProperties} />
      </div>
      <div className={`sa-stage${feedback && !won ? (last.correct ? ' is-ok' : ' is-bad') : ''}`} key={feedback ? `f${last.trial}` : 'stage'}>
        {voice === 'none' ? (
          <div className="sa-novoice" role="alert">
            <strong>No voice available</strong>
            <span className="small">
              This browser has no speech voice, so the syllables can't be spoken. Try another browser, or add a text-to-speech voice in your system
              settings, then reload the page.
            </span>
          </div>
        ) : (
          <>
            <Ear spoken={playing && phase !== 'lead' ? spoken : 0} />
            <p className="sa-status" aria-live="polite">
              {statusText(props)}
            </p>
          </>
        )}
      </div>
      <div className="sa-choices" role="group" aria-label="Which syllable did you hear?">
        {(['a', 'b'] as const).map((side) => {
          const syllable = trial?.pair[side];
          const mark = feedback ? (syllable === last.heard ? ' is-answer' : syllable === last.said ? ' is-wrong' : '') : '';
          return (
            <button
              key={side}
              type="button"
              className={`sa-choice${mark}`}
              disabled={!showing}
              aria-disabled={phase !== 'listen'}
              onPointerDown={(e) => {
                // Pointer-down feels faster than click. Only the main button answers.
                if (e.button !== 0) return;
                e.preventDefault();
                onAnswer(side);
              }}
              onKeyDown={(e) => {
                if (e.repeat || (e.key !== 'Enter' && e.key !== ' ')) return;
                e.preventDefault();
                onAnswer(side);
              }}
            >
              <span className="sa-syllable">{showing || won ? syllable : '?'}</span>
              <kbd aria-hidden>{side === 'a' ? '←' : '→'}</kbd>
            </button>
          );
        })}
      </div>
      {s ? (
        <dl className="sa-summary">
          {s.byPair.map((p, i) => (
            <div key={p.pair} className={p.correct === p.total ? 'is-full' : undefined} style={{ '--i': i } as CSSProperties}>
              <dt>{p.pair}</dt>
              <dd>
                {p.correct}/{p.total}
              </dd>
            </div>
          ))}
        </dl>
      ) : (
        <p className="sa-hint muted small">Tap the syllable you heard, or press ← / → (or 1 / 2).</p>
      )}
    </div>
  );
}
