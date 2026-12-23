import type { CSSProperties } from 'react';
import { CardView } from './cards';
import { BACK, KINDS, type Kind, type OverdriveState, type OverdriveSummary } from './engine';

export type Phase = 'intro' | 'gap' | 'stim';

export interface Flash {
  kind: 'correct' | 'wrong';
  key: number;
}

export const ANSWERS: { kind: Kind; label: string; key: string }[] = [
  { kind: 'picture', label: 'Picture', key: '1' },
  { kind: 'color', label: 'Color', key: '2' },
  { kind: 'both', label: 'Both', key: '3' },
  { kind: 'neither', label: 'Neither', key: '4' },
];
export const KIND_LABEL: Record<Kind, string> = { picture: 'Picture', color: 'Color', both: 'Both', neither: 'Neither' };

interface Props {
  state: OverdriveState;
  phase: Phase;
  shown: number;
  started: boolean;
  won: boolean;
  flash: Flash | null;
  timeLeft: number;
  secondsLeft: number;
  multiplier: number;
  summary: OverdriveSummary | null;
  onAnswer: (kind: Kind) => void;
}

const STRIP_MAX = 40;

export function Board({ state, phase, shown, started, won, flash, timeLeft, secondsLeft, multiplier, summary, onAnswer }: Props) {
  const n = state.answers.length;
  const playing = started && !won;
  const strip = state.answers.slice(-STRIP_MAX);
  const low = playing && secondsLeft <= 10;
  const behind = started && !won ? Math.min(BACK, phase === 'gap' ? shown + 1 : shown) : 0;
  let stage;
  if (won && summary) {
    stage = (
      <span className="mb-done">
        <strong>Time!</strong>
        <span className="muted small">
          {summary.correct} right · {summary.accuracy}% · best streak {summary.bestStreak}
        </span>
        <ul className="mbo-kinds">
          {KINDS.map((k, i) => (
            <li key={k} style={{ '--i': i } as CSSProperties}>
              {KIND_LABEL[k]} {summary.byKind[k].right}/{summary.byKind[k].total}
            </li>
          ))}
        </ul>
      </span>
    );
  } else if (!started) {
    stage = <span className="mb-ready">READY</span>;
  } else if (phase === 'gap') {
    stage = null;
  } else {
    stage = (
      <span className="mb-card-wrap">
        <span className="mb-card" key={shown}>
          <CardView card={state.cards[shown]} className="mb-face" />
        </span>
        {phase === 'intro' && <span className="mb-caption">Remember this one ({shown + 1} of {BACK})</span>}
      </span>
    );
  }
  return (
    <div className={`mb-board${won ? ' is-won' : ''}${low ? ' is-low' : ''}`}>
      <div className="mb-top">
        <span className={`mb-chip${multiplier > 1 ? ' is-hot' : ''}`} key={multiplier}>
          ×{multiplier}
        </span>
        <span className="mb-chip mb-clock" aria-label={`${secondsLeft} seconds left`}>
          {secondsLeft}s
        </span>
      </div>
      <div className="mb-timebar" aria-hidden>
        <span style={{ '--p': timeLeft } as CSSProperties} />
      </div>
      <p className="mb-legend">
        What does it share with the card <strong>two before</strong>?
      </p>
      <div className="mb-stage">
        <div className="mb-pile" aria-hidden>
          {Array.from({ length: behind }, (_, i) => (
            <span key={shown - behind + i} className="mb-back" style={{ '--i': i } as CSSProperties} />
          ))}
        </div>
        {flash && !won && <span className={`mb-flash flash-${flash.kind}`} key={flash.key} aria-hidden />}
        <div className="mb-inner">{stage}</div>
      </div>
      <div className="mb-answers mbo-answers" role="group" aria-label="Answer">
        {ANSWERS.map((a) => (
          <button
            key={a.kind}
            type="button"
            className={`mb-answer mbo-answer is-${a.kind}`}
            disabled={!playing}
            aria-label={`${a.label} (${a.key})`}
            onPointerDown={(e) => {
              if (e.button !== 0) return;
              e.preventDefault();
              onAnswer(a.kind);
            }}
            onKeyDown={(e) => {
              if (e.repeat) return;
              if (e.key === 'Enter' || e.key === ' ') {
                e.preventDefault();
                onAnswer(a.kind);
              }
            }}
          >
            <small aria-hidden>{a.key}</small> {a.label}
          </button>
        ))}
      </div>
      <div className="mb-strip" aria-hidden>
        {strip.map((a, i) => (
          <span key={n - strip.length + i} className={a.correct ? 'is-correct' : 'is-wrong'} style={{ '--i': i } as CSSProperties} />
        ))}
      </div>
      <p className="mb-hint muted small">1 picture · 2 color · 3 both · 4 neither. Compare with the card two before, not the one just before.</p>
    </div>
  );
}
