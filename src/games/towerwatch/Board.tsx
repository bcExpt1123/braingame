import { memo, type CSSProperties, type KeyboardEvent, type PointerEvent } from 'react';
import { summarize, windowName, type RoundRecord, type Style, type TowerWatchState } from './engine';

/** hold: not started or paused · study: first view · blank · search: second view · feedback · done */
export type Phase = 'hold' | 'study' | 'blank' | 'search' | 'feedback' | 'done';

interface Props {
  state: TowerWatchState;
  phase: Phase;
  started: boolean;
  won: boolean;
  /** 1 → 0 while searching. */
  timeLeft: number;
  last: RoundRecord | null;
  /** Wrong window just tapped, with a key to replay the shake. */
  miss: { index: number; key: number } | null;
  onTap: (index: number) => void;
}

const Win = memo(function Win({
  index, style, cols, total, mark, disabled, label, innerKey, onTap,
}: { index: number; style: Style | null; cols: number; total: number; mark: string; disabled: boolean; label: string; innerKey: string; onTap: (i: number) => void }) {
  const move = (e: KeyboardEvent<HTMLButtonElement>) => {
    const step: Record<string, number> = { ArrowLeft: -1, ArrowRight: 1, ArrowUp: -cols, ArrowDown: cols };
    const d = step[e.key];
    if (d == null) return false;
    const next = index + d;
    if (next < 0 || next >= total || (Math.abs(d) === 1 && Math.floor(next / cols) !== Math.floor(index / cols))) return true;
    (e.currentTarget.parentElement?.querySelector(`[data-i="${next}"]`) as HTMLElement | null)?.focus();
    return true;
  };
  return (
    <button
      type="button"
      data-i={index}
      className={`tw-win${mark}`}
      style={{ '--d': Math.floor(index / cols) + (index % cols) } as CSSProperties}
      disabled={disabled}
      aria-label={label}
      onPointerDown={(e: PointerEvent) => {
        if (e.button !== 0) return;
        e.preventDefault();
        onTap(index);
      }}
      onKeyDown={(e) => {
        if (move(e)) {
          e.preventDefault();
          return;
        }
        if (e.repeat) return;
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          onTap(index);
        }
      }}
    >
      <span key={innerKey} className={`tw-pane${style ? ` is-${style}` : ' is-blank'}`} />
    </button>
  );
});

const PROMPT: Record<Phase, string> = {
  hold: 'Remember the tower. One window will change.',
  study: 'Remember the tower…',
  blank: '…',
  search: 'Which window changed?',
  feedback: '',
  done: '',
};

export function Board({ state, phase, started, won, timeLeft, last, miss, onTap }: Props) {
  const n = state.records.length;
  const total = state.towers.length;
  const shown = phase === 'feedback' || phase === 'done' ? n - 1 : n;
  const t = state.towers[Math.max(0, Math.min(shown, total - 1))];
  const fb = (phase === 'feedback' || phase === 'done') && last;
  const view: (Style | null)[] = phase === 'study' ? t.before : phase === 'search' || fb ? t.after : t.before.map(() => null);
  const s = won ? summarize(state) : null;
  return (
    <div className={`tw-board${won ? ' is-won' : ''}`} style={{ '--cols': t.cols } as CSSProperties}>
      <div className="qm-top">
        <span className="qm-chip">
          Round {Math.min(phase === 'feedback' || phase === 'done' ? n : n + 1, total)}/{total}
        </span>
        <span className="qm-chip">{state.records.filter((r) => r.found).length} found</span>
        <span className="qm-chip qm-clock">{phase === 'search' ? `${Math.ceil((timeLeft * state.limitMs) / 1000)} s` : '—'}</span>
      </div>
      <div className="qm-timebar" aria-hidden>
        <span style={{ '--p': phase === 'search' ? Math.max(0, timeLeft) : 0 } as CSSProperties} />
      </div>
      <p className="tw-prompt small" aria-live="polite">
        {s
          ? `${s.found} of ${s.rounds} found${s.found ? ` · median ${(s.medianRtMs / 1000).toFixed(1)} s` : ''}${s.wrongTaps ? ` · ${s.wrongTaps} wrong taps` : ''}`
          : fb
            ? last.found
              ? `✓ Found${last.speedBonus ? ` · +${last.speedBonus} speed` : ''}`
              : `⏱ This one changed: ${last.from} → ${last.to}`
            : started
              ? PROMPT[phase]
              : PROMPT.hold}
      </p>
      <div className={`tw-tower is-${phase}${fb ? (last.found ? ' is-right' : ' is-missed') : ''}`}>
        <div className="tw-roof" aria-hidden />
        <div className="tw-grid" role="group" aria-label="Windows">
          {view.map((style, i) => {
            const isChanged = fb && i === t.changed;
            const mark = isChanged ? (last.found ? ' is-found' : ' is-missed') : state.wrongTapped.includes(i) && phase === 'search' ? ' is-wrong' : '';
            return (
              <Win
                key={i}
                index={i}
                style={started ? style : null}
                cols={t.cols}
                total={view.length}
                mark={mark}
                disabled={phase !== 'search'}
                label={windowName(t, i)}
                innerKey={`${shown}-${phase === 'search' || fb ? 'b' : phase}-${miss?.index === i ? miss.key : 0}`}
                onTap={onTap}
              />
            );
          })}
        </div>
        <div className="tw-door" aria-hidden />
      </div>
      <div className="tw-strip" aria-hidden>
        {state.records.map((r, i) => (
          <span key={i} className={r.found ? (r.wrongTaps ? 'is-part' : 'is-correct') : 'is-wrong'} style={{ '--i': i } as CSSProperties} />
        ))}
      </div>
    </div>
  );
}
