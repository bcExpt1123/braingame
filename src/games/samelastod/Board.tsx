import type { CSSProperties } from 'react';
import { SymbolView } from '../samelast/symbols';
import { currentIndex, type Kind, type OverdriveState, type OverdriveSummary } from './engine';
import { ANSWER_MS } from './settings';

export type Phase = 'intro0' | 'intro1' | 'gap' | 'stim';

export interface Flash {
  kind: 'correct' | 'wrong';
  key: number;
}

interface Props {
  state: OverdriveState;
  phase: Phase;
  started: boolean;
  paused: boolean;
  won: boolean;
  flash: Flash | null;
  timeLeft: number;
  secondsLeft: number;
  multiplier: number;
  summary: OverdriveSummary | null;
  onAnswer: (kind: Kind) => void;
}

const STRIP_MAX = 40;

export const ANSWERS: { kind: Kind; label: string; sub: string; key: string }[] = [
  { kind: 'last', label: 'Last', sub: '← · 1', key: 'ArrowLeft' },
  { kind: 'before', label: 'Two back', sub: '↓ · 2', key: 'ArrowDown' },
  { kind: 'neither', label: 'Neither', sub: '→ · 3', key: 'ArrowRight' },
];

const KIND_LABEL: Record<Kind, string> = { last: 'Last', before: 'Two back', neither: 'Neither' };

export function Board({ state, phase, started, paused, won, flash, timeLeft, secondsLeft, multiplier, summary, onAnswer }: Props) {
  const n = state.answers.length;
  const playing = started && !won;
  const strip = state.answers.slice(-STRIP_MAX);
  const low = playing && secondsLeft <= 10;
  let stage;
  if (won && summary) {
    stage = (
      <span className="sl-done">
        <strong>Time!</strong>
        <span className="muted small">
          {summary.correct} right · {summary.accuracy}% · best streak {summary.bestStreak}
        </span>
        <ul className="slo-kinds">
          {(['last', 'before', 'neither'] as const).map((k, i) => (
            <li key={k} style={{ '--i': i } as CSSProperties}>
              {KIND_LABEL[k]} {summary.byKind[k].right}/{summary.byKind[k].total}
            </li>
          ))}
        </ul>
      </span>
    );
  } else if (!started) {
    stage = <span className="sl-ready">READY</span>;
  } else if (phase === 'intro0' || phase === 'intro1') {
    const i = phase === 'intro0' ? 0 : 1;
    stage = (
      <span className="sl-card-wrap">
        <SymbolView key={`intro${i}`} id={state.symbols[i]} className="sl-symbol" />
        <span className="sl-caption">{i === 0 ? 'Remember this one…' : '…and this one'}</span>
      </span>
    );
  } else if (phase === 'stim') {
    stage = (
      <span className="sl-card-wrap">
        <SymbolView key={n} id={state.symbols[currentIndex(state)]} className="sl-symbol" />
        <span className={`slo-window${paused ? ' is-paused' : ''}`} key={`w${n}`} aria-hidden>
          <span style={{ '--ms': `${ANSWER_MS}ms` } as CSSProperties} />
        </span>
      </span>
    );
  } else {
    stage = null;
  }
  return (
    <div className={`sl-board${won ? ' is-won' : ''}${low ? ' is-low' : ''}`}>
      <div className="sl-top">
        <span className={`sl-chip${multiplier > 1 ? ' is-hot' : ''}`} key={multiplier}>
          ×{multiplier}
        </span>
        <span className="sl-chip sl-clock" aria-label={`${secondsLeft} seconds left`}>
          {secondsLeft}s
        </span>
      </div>
      <div className="sl-timebar" aria-hidden>
        <span style={{ '--p': timeLeft } as CSSProperties} />
      </div>
      <p className="sl-legend">
        Same as the <strong>last</strong> one, the one <strong>two back</strong>, or <strong>neither</strong>?
      </p>
      <div className="sl-stage">
        <div className={`sl-inner${flash && !won ? ` flash-${flash.kind}` : ''}`} key={flash?.key ?? 0}>
          {stage}
        </div>
      </div>
      <div className="sl-answers slo-answers" role="group" aria-label="Answer">
        {ANSWERS.map((a) => (
          <button
            key={a.kind}
            type="button"
            className={`sl-answer is-${a.kind === 'last' ? 'yes' : a.kind === 'before' ? 'before' : 'no'}`}
            disabled={!playing}
            aria-label={`${a.label} (${a.sub})`}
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
            <span>{a.label}</span>
            <small aria-hidden>{a.sub}</small>
          </button>
        ))}
      </div>
      <div className="sl-strip" aria-hidden>
        {strip.map((a, i) => (
          <span key={n - strip.length + i} className={a.correct ? 'is-correct' : a.said == null ? 'is-missed' : 'is-wrong'} style={{ '--i': i } as CSSProperties} />
        ))}
      </div>
      <p className="sl-hint muted small">2 s per symbol. A symbol that matches both the last one and the one before counts as the last one.</p>
    </div>
  );
}
