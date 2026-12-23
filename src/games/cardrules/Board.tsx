import type { CSSProperties } from 'react';
import { COLORS, isDone, ruleText, summarize, type Card, type CardRulesState, type Rule, type Trial, type TrialResult } from './engine';

export interface Flash {
  kind: TrialResult | 'early';
  key: number;
}

const FLASH_TEXT: Record<Flash['kind'], string> = {
  hit: 'Match ✓',
  miss: 'That one fit: missed',
  false_alarm: "Doesn't fit the rule",
  correct_rejection: 'Let it pass ✓',
  early: 'Too early',
};

const STAR = Array.from({ length: 10 }, (_, i) => {
  const r = i % 2 ? 17 : 40;
  const a = (Math.PI / 5) * i - Math.PI / 2;
  return `${(50 + r * Math.cos(a)).toFixed(1)},${(53 + r * Math.sin(a)).toFixed(1)}`;
}).join(' ');

function ShapePath({ shape }: { shape: number }) {
  switch (shape) {
    case 0:
      return <circle cx="50" cy="50" r="34" />;
    case 1:
      return <rect x="18" y="18" width="64" height="64" rx="6" />;
    case 2:
      return <polygon points="50,14 88,82 12,82" />;
    default:
      return <polygon points={STAR} />;
  }
}

/** A card face: one shape in one color and fill, drawn in a 100 × 100 box. */
export function CardFace({ card, id, className }: { card: Card; id: string; className?: string }) {
  const c = COLORS[card.color];
  return (
    <svg className={`cr-face${className ? ` ${className}` : ''}`} viewBox="0 0 100 100" data-color={c} aria-hidden>
      {card.fill === 2 && (
        <defs>
          <pattern id={id} width="8" height="8" patternUnits="userSpaceOnUse" patternTransform="rotate(45)">
            <rect width="4" height="8" className="cr-ink" />
          </pattern>
        </defs>
      )}
      <g className="cr-ink-stroke" fill={card.fill === 0 ? 'var(--cr-ink)' : card.fill === 2 ? `url(#${id})` : 'none'} strokeWidth={card.fill === 1 ? 7 : 4} strokeLinejoin="round">
        <ShapePath shape={card.shape} />
      </g>
    </svg>
  );
}

/** A small sign for the rule: a color swatch, or the shape or fill alone in the text color. */
function RuleIcon({ rule }: { rule: Rule }) {
  if (rule.feature === 'color') return <span className="cr-swatch" data-color={COLORS[rule.value]} />;
  const card: Card = rule.feature === 'shape' ? { color: 0, shape: rule.value, fill: 1 } : { color: 0, shape: 1, fill: rule.value };
  return <CardFace card={card} id="cr-rule-p" className="cr-rule-icon is-plain" />;
}

interface Props {
  state: CardRulesState;
  started: boolean;
  won: boolean;
  /** The card on screen, or null in the gap. */
  item: Trial | null;
  /** The rule in force (the next card's rule while it is being announced). */
  rule: Rule | null;
  announcing: boolean;
  flash: Flash | null;
  onPress: () => void;
}

export function Board({ state, started, won, item, rule, announcing, flash, onPress }: Props) {
  const answered = state.responses.length;
  const s = won ? summarize(state) : null;
  return (
    <div className={`cr-board${won ? ' is-won' : ''}`}>
      <div className="cr-progress" aria-hidden>
        <span style={{ '--p': answered / state.trials.length } as CSSProperties} />
      </div>
      <div className={`cr-rule${announcing ? ' is-new' : ''}`} aria-live="polite" key={announcing ? `r${answered}` : 'rule'}>
        {started && rule ? (
          <>
            <span className="cr-rule-label">{announcing ? 'New rule' : 'Rule'}</span>
            <RuleIcon rule={rule} />
            <strong>Press for {ruleText(rule)}</strong>
          </>
        ) : (
          <span className="muted">The rule shows here, and changes every few cards.</span>
        )}
      </div>
      <button
        type="button"
        className="cr-stage"
        disabled={!started || isDone(state)}
        aria-label="Press (Space or J)"
        onPointerDown={(e) => {
          if (e.button !== 0) return;
          e.preventDefault();
          onPress();
        }}
        onKeyDown={(e) => {
          if (e.key === 'Enter') {
            e.preventDefault();
            onPress();
          }
        }}
      >
        <span className={`cr-inner${flash && !won ? ` flash-${flash.kind}` : ''}`} key={flash?.key ?? 0}>
          {won && s ? (
            <span className="cr-done">
              <strong>Done!</strong>
              <span className="muted small">
                {s.accuracy}% right · {s.rules} rules
              </span>
            </span>
          ) : !started ? (
            <span className="cr-ready">READY</span>
          ) : item ? (
            <span className="cr-card" key={answered}>
              <CardFace card={item.card} id={`cr-p${answered}`} />
            </span>
          ) : (
            <span className="cr-fix" />
          )}
          {flash && !won && <span className={`cr-feedback is-${flash.kind}`}>{FLASH_TEXT[flash.kind]}</span>}
        </span>
      </button>
      <div className="cr-strip" aria-hidden>
        {state.trials.map((t, i) => (
          <span
            key={i}
            className={`${state.responses[i] ? `is-${state.responses[i].result}` : ''}${t.newRule && i > 0 ? ' is-switch' : ''}`}
            style={{ '--i': i } as CSSProperties}
          />
        ))}
      </div>
      <p className="cr-hint muted small">Press only when the card fits the rule: tap the card, or press Space or J. Otherwise let it pass.</p>
    </div>
  );
}
