import type { CSSProperties, KeyboardEvent, PointerEvent } from 'react';
import { colorOf, LIMIT_MS, OPTION_NAMES, pct, summarize, type ColorId, type OddsOnState, type Option, type Round, type RoundRecord } from './engine';

export type Phase = 'show' | 'feedback' | 'done';

interface Props {
  state: OddsOnState;
  phase: Phase;
  started: boolean;
  paused: boolean;
  won: boolean;
  timeLeft: number;
  last: RoundRecord | null;
  onPick: (option: number) => void;
}

/** A mark per color, so the colors can be told apart without color vision. */
const GLYPH: Record<ColorId, string> = { blue: '●', red: '▲', green: '■', yellow: '★' };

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

function Marble({ c, i }: { c: ColorId; i: number }) {
  return (
    <span className="oo-marble" style={{ '--c': colorOf(c).css, '--i': i } as CSSProperties}>
      {GLYPH[c]}
    </span>
  );
}

function Spinner({ items }: { items: ColorId[] }) {
  const n = items.length;
  const r = 46;
  const slice = (i: number) => {
    const a0 = (i / n) * Math.PI * 2 - Math.PI / 2;
    const a1 = ((i + 1) / n) * Math.PI * 2 - Math.PI / 2;
    const large = a1 - a0 > Math.PI ? 1 : 0;
    return `M50 50 L${50 + r * Math.cos(a0)} ${50 + r * Math.sin(a0)} A${r} ${r} 0 ${large} 1 ${50 + r * Math.cos(a1)} ${50 + r * Math.sin(a1)} Z`;
  };
  const mid = (i: number) => ((i + 0.5) / n) * Math.PI * 2 - Math.PI / 2;
  return (
    <svg viewBox="0 0 100 100" className="oo-spinner" aria-hidden>
      {items.map((c, i) => (
        <path key={i} d={slice(i)} fill={colorOf(c).css} className="oo-slice" />
      ))}
      {items.map((c, i) => (
        <text key={`t${i}`} x={50 + 32 * Math.cos(mid(i))} y={50 + 32 * Math.sin(mid(i))} className="oo-glyph">
          {GLYPH[c]}
        </text>
      ))}
      <circle cx={50} cy={50} r={5} className="oo-hub" />
      <path d="M50 50 L50 18" className="oo-needle" />
    </svg>
  );
}

function OptionView({ round, option }: { round: Round; option: Option }) {
  if (round.display === 'spinners') return <Spinner items={option.items} />;
  if (round.display === 'cards')
    return (
      <span className="oo-cards">
        {option.items.map((c, i) => (
          <span key={i} className="oo-card" style={{ '--c': colorOf(c).css, '--i': i } as CSSProperties}>
            {GLYPH[c]}
          </span>
        ))}
      </span>
    );
  return (
    <span className="oo-bag">
      {option.items.map((c, i) => (
        <Marble key={i} c={c} i={i} />
      ))}
    </span>
  );
}

const VERB: Record<Round['display'], string> = { bags: 'Draw a marble', spinners: 'Spin once', cards: 'Draw a card' };

export function Board({ state, phase, started, paused, won, timeLeft, last, onPick }: Props) {
  const n = state.records.length;
  const total = state.rounds.length;
  const shown = phase === 'show' ? n : n - 1;
  const round = state.rounds[Math.max(0, Math.min(shown, total - 1))];
  const visible = started && !paused;
  const playing = visible && !won && phase === 'show';
  const target = colorOf(round.target);
  const s = won ? summarize(state) : null;
  return (
    <div className={`oo-board${won ? ' is-won' : ''}`}>
      <div className="qm-top">
        <span className="qm-chip">
          Round {Math.min(phase === 'show' ? n + 1 : n, total)}/{total}
        </span>
        <span className="qm-chip">{state.records.filter((r) => r.correct).length} right</span>
        <span className="qm-chip qm-clock">{phase === 'show' && started && !won ? `${Math.ceil((timeLeft * LIMIT_MS) / 1000)} s` : '—'}</span>
      </div>
      <div className="qm-timebar" aria-hidden>
        <span style={{ '--p': phase === 'show' ? Math.max(0, timeLeft) : 0 } as CSSProperties} />
      </div>
      <p className="oo-legend" key={shown}>
        {visible ? (
          <>
            {VERB[round.display]}: which gives the better chance of{' '}
            <span className="oo-target" style={{ '--c': target.css } as CSSProperties}>
              {GLYPH[round.target]} {target.name}
            </span>
            ?
          </>
        ) : (
          'Which gives the better chance of the color?'
        )}
      </p>
      <div className="oo-options" role="group" aria-label="Choices">
        {round.options.map((o, i) => {
          const fb = (phase === 'feedback' || won) && last;
          const cls = fb ? (i === last.answer ? ' is-answer' : i === last.given ? ' is-miss' : ' is-other') : '';
          return (
            <button key={i} type="button" className={`oo-option${cls}`} disabled={!playing} aria-label={`${OPTION_NAMES[i]}: ${o.hits} ${target.name} of ${o.total} (${i === 0 ? 'left arrow or 1' : 'right arrow or 2'})`} {...pickHandlers(i, onPick)}>
              <span className="oo-name">{OPTION_NAMES[i]}</span>
              <span className="oo-content" key={shown}>
                {visible ? <OptionView round={round} option={o} /> : <span className="oo-blank muted">{paused ? 'Paused' : '?'}</span>}
              </span>
              <span className="oo-odds">{fb ? `${o.hits} of ${o.total} = ${pct(o)}%` : ' '}</span>
            </button>
          );
        })}
      </div>
      <p className={`oo-last small${last ? (last.correct ? ' is-correct' : ' is-wrong') : ''}`} aria-live="polite">
        {s
          ? `${s.correct} right · ${s.accuracy}% · traps ${s.trapRight}/${s.trapTotal}`
          : last
            ? last.given == null
              ? `⏱ Time · it was ${OPTION_NAMES[last.answer]}`
              : last.correct
                ? `✓ ${OPTION_NAMES[last.answer]}${last.speedBonus ? ` · +${last.speedBonus} speed` : ''}`
                : `✗ It was ${OPTION_NAMES[last.answer]}${last.trap ? ': more of the color, but out of more' : ''}`
            : ' '}
      </p>
      <div className="oo-strip" aria-hidden>
        {state.records.map((r, i) => (
          <span key={i} className={r.correct ? 'is-correct' : r.given == null ? 'is-timeout' : 'is-wrong'} style={{ '--i': i } as CSSProperties} />
        ))}
      </div>
    </div>
  );
}
