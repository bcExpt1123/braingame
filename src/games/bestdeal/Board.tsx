import type { CSSProperties, KeyboardEvent, PointerEvent } from 'react';
import { GROUP_NAMES, summarize, valueText, type BestDealState, type Round, type RoundRecord } from './engine';

export type Phase = 'show' | 'feedback' | 'done';

interface Props {
  state: BestDealState;
  phase: Phase;
  started: boolean;
  paused: boolean;
  won: boolean;
  /** 1 → 0 while the round is up. */
  timeLeft: number;
  last: RoundRecord | null;
  onPick: (group: number) => void;
}

const COIN_CLASS: Record<number, string> = { 1: 'c1', 2: 'c2', 5: 'c5', 10: 'c10', 20: 'c20', 50: 'c50', 100: 'c100' };

/** Pointer-down picks (a speed game can't wait for click); Enter/Space for a focused button. */
function pickHandlers(i: number, onPick: (i: number) => void) {
  return {
    onPointerDown: (e: PointerEvent) => {
      if (e.button !== 0) return;
      e.preventDefault();
      onPick(i);
    },
    onKeyDown: (e: KeyboardEvent) => {
      if (e.repeat) return;
      if (e.key === 'Enter' || e.key === ' ') {
        e.preventDefault();
        onPick(i);
      }
    },
  };
}

function Items({ round, group }: { round: Round; group: number }) {
  return (
    <span className={`bd-items is-${round.kind}`}>
      {round.groups[group].map((v, i) =>
        round.kind === 'coins' ? (
          <span key={i} className={`bd-coin ${COIN_CLASS[v]}`} style={{ '--i': i } as CSSProperties}>
            {v}
          </span>
        ) : (
          <span key={i} className="bd-tag" style={{ '--i': i } as CSSProperties}>
            {valueText('tags', v)}
          </span>
        ),
      )}
    </span>
  );
}

export function Board({ state, phase, started, paused, won, timeLeft, last, onPick }: Props) {
  const n = state.records.length;
  const total = state.rounds.length;
  const shown = phase === 'show' ? n : n - 1;
  const round = state.rounds[Math.max(0, Math.min(shown, total - 1))];
  const visible = started && !paused;
  const playing = visible && phase === 'show';
  const s = won ? summarize(state) : null;
  return (
    <div className={`bd-board${won ? ' is-won' : ''}`} style={{ '--g': round.groups.length } as CSSProperties}>
      <div className="qm-top">
        <span className="qm-chip">
          Round {Math.min(phase === 'show' ? n + 1 : n, total)}/{total}
        </span>
        <span className="qm-chip">{state.records.filter((r) => r.correct).length} right</span>
        <span className="qm-chip qm-clock">{phase === 'show' && started && !won ? `${Math.ceil((timeLeft * state.limitMs) / 1000)} s` : '—'}</span>
      </div>
      <div className="qm-timebar" aria-hidden>
        <span style={{ '--p': phase === 'show' ? Math.max(0, timeLeft) : 0 } as CSSProperties} />
      </div>
      <p className="bd-legend">
        Which group is worth the <strong>most</strong>?
      </p>
      <div className="bd-groups" role="group" aria-label="Groups">
        {round.groups.map((_, g) => {
          const fb = phase === 'feedback' && last;
          const cls = fb ? (g === last.answer ? ' is-answer' : g === last.given ? ' is-miss' : ' is-other') : '';
          return (
            <button key={g} type="button" className={`bd-group${cls}`} disabled={!playing} aria-label={`Group ${GROUP_NAMES[g]} (key ${g + 1})`} {...pickHandlers(g, onPick)}>
              <span className="bd-name">{GROUP_NAMES[g]}</span>
              {/* Keyed content, not the button, so each round deals in without the button losing focus. */}
              <span className="bd-content" key={shown}>
                {visible ? <Items round={round} group={g} /> : <span className="bd-blank muted">{paused ? 'Paused' : '?'}</span>}
              </span>
              <span className="bd-total">{fb ? `= ${valueText(round.kind, last.totals[g])}` : ' '}</span>
            </button>
          );
        })}
      </div>
      <p className={`bd-last small${last ? (last.correct ? ' is-correct' : ' is-wrong') : ''}`} aria-live="polite">
        {s
          ? `${s.correct} right · ${s.accuracy}%${s.correct ? ` · median ${(s.medianRtMs / 1000).toFixed(2)} s` : ''}`
          : last
            ? last.given == null
              ? `⏱ Time · it was ${GROUP_NAMES[last.answer]}`
              : last.correct
                ? `✓ ${GROUP_NAMES[last.answer]}${last.speedBonus ? ` · +${last.speedBonus} speed` : ''}`
                : `✗ It was ${GROUP_NAMES[last.answer]}`
            : ' '}
      </p>
      <div className="bd-strip" aria-hidden>
        {state.records.map((r, i) => (
          <span key={i} className={r.correct ? 'is-correct' : r.given == null ? 'is-timeout' : 'is-wrong'} style={{ '--i': i } as CSSProperties} />
        ))}
      </div>
    </div>
  );
}
