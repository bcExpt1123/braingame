import type { CSSProperties } from 'react';
import type { SpeechStatus } from '../listenback/speech';
import { lookName, type Response, type SoundSightSummary, type Trial } from './engine';
import { LookShape } from './Shapes';

export type Phase = 'idle' | 'lead' | 'card' | 'feedback' | 'done';

interface Props {
  phase: Phase;
  trial: Trial;
  n: number;
  trials: number;
  voice: SpeechStatus;
  /** Share of answer time left, 0–1. */
  timeLeft: number;
  last: Response | null;
  responses: readonly Response[];
  summary: SoundSightSummary | null;
  onPick: (i: number) => void;
  onRepeat: () => void;
}

export function Board({ phase, trial, n, trials, voice, timeLeft, last, responses, summary, onPick, onRepeat }: Props) {
  const won = phase === 'done';
  const noVoice = voice === 'none';
  const showCard = phase === 'card' || phase === 'feedback';
  const fb = phase === 'feedback' ? last : null;
  const cueShown = noVoice || fb != null;
  let caption;
  if (phase === 'idle') caption = voice === 'checking' ? 'Getting the voice ready…' : 'Press Start and listen: you hear "color" or "shape".';
  else if (won && summary) caption = `${summary.right} of ${summary.answered} right · conflict cards ${summary.conflictAccuracy ?? '—'}%`;
  else if (fb)
    caption =
      fb.result === 'right' ? (
        <span className="ss-ok">Right: same {trial.cue}</span>
      ) : fb.result === 'timeout' ? (
        <span className="ss-bad">Too slow: the {lookName(trial.options[trial.answer])} has the same {trial.cue}</span>
      ) : (
        <span className="ss-bad">
          {fb.lure ? `That one matches the ${trial.cue === 'color' ? 'shape' : 'color'}. ` : ''}You heard {trial.cue}.
        </span>
      );
  else if (phase === 'card') caption = `Pick the tile with the same ${noVoice ? trial.cue : '…'} as the card (keys 1–4).`;
  else caption = <span className="muted">Listen…</span>;

  return (
    <div className={`ss-board${won ? ' is-won' : ''}`}>
      <div className="ss-top">
        <span className="ss-chip">Card {Math.min(n, trials)} / {trials}</span>
        <button type="button" className="ss-chip ss-repeat" disabled={phase !== 'card' || noVoice} onClick={onRepeat} title="Say the cue again (R)">
          🔊 Again
        </button>
      </div>
      <div className="ss-timebar" aria-hidden>
        <span style={{ '--p': phase === 'card' ? timeLeft : phase === 'lead' ? 1 : 0 } as CSSProperties} />
      </div>
      <div className={`ss-cue${phase === 'lead' && !noVoice ? ' is-speaking' : ''}`} aria-live="polite">
        {phase === 'idle' || won ? (
          <span className="muted small">The spoken cue shows here after each answer.</span>
        ) : cueShown && phase !== 'lead' ? (
          <>
            <span className="ss-cue-label">{noVoice ? 'Cue' : 'You heard'}</span>
            <strong>{trial.cue}</strong>
          </>
        ) : noVoice ? (
          <>
            <span className="ss-cue-label">Cue</span>
            <strong>{trial.cue}</strong>
          </>
        ) : (
          <span className="ss-speaker" aria-label="Listen">
            <span />
            <span />
            <span />
          </span>
        )}
      </div>
      {noVoice && phase !== 'idle' && (
        <p className="ss-novoice small" role="status">
          No speech voice in this browser, so the cue is shown as text instead.
        </p>
      )}
      <div className="ss-stage">
        {showCard ? (
          <div className={`ss-card${trial.conflict ? ' is-conflict' : ''}`} key={n}>
            <LookShape look={trial.card} />
            <span className="ss-word">{trial.printed.toUpperCase()}</span>
          </div>
        ) : won ? (
          <strong className="ss-done">Done!</strong>
        ) : (
          <span className="ss-fix" />
        )}
      </div>
      <div className="ss-options" role="group" aria-label="Answer tiles">
        {trial.options.map((o, i) => {
          const cls = fb ? (i === trial.answer ? ' is-answer' : i === fb.picked ? ' is-wrong' : ' is-dim') : '';
          return (
            <button
              key={`${n}-${i}`}
              type="button"
              className={`ss-option${cls}`}
              disabled={phase !== 'card'}
              aria-label={`${lookName(o)} (key ${i + 1})`}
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
              {showCard ? <LookShape look={o} /> : <span className="ss-blank" />}
              <span className="ss-key">{i + 1}</span>
            </button>
          );
        })}
      </div>
      <p className="ss-caption" aria-live="polite">{caption}</p>
      <div className="ss-strip" aria-hidden>
        {responses.map((r, i) => (
          <span key={i} className={`is-${r.result}`} style={{ '--i': i } as CSSProperties} />
        ))}
      </div>
    </div>
  );
}
