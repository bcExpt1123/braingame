import type { CSSProperties } from 'react';
import { tapsOn, type GameEvent, type GhState, type Summary } from './engine';

interface Props {
  state: GhState;
  started: boolean;
  won: boolean;
  /** Latest bloom / loss / refusal per pot, for a short flash. */
  flashes: (GameEvent | null)[];
  summary: Summary | null;
  onTap: (i: number) => void;
}

/** Gauge geometry inside each pot's 100 × 170 drawing. */
const TOP = 40;
const BOTTOM = 150;
const H = BOTTOM - TOP;
const y = (level: number) => BOTTOM - level * H;

const FLASH_TEXT: Record<string, string> = { bloom: 'Bloom!', drown: 'Drowned', wilt: 'Wilted', busy: 'All taps busy' };

export function Board({ state, started, won, flashes, summary, onTap }: Props) {
  const left = Math.max(0, state.durationMs - state.elapsedMs);
  const on = tapsOn(state);
  return (
    <div className={`gh-board${won ? ' is-won' : ''}`}>
      <div className="gh-top">
        <span className="gh-chip">
          Taps {on}/{state.maxTaps}
        </span>
        <span className="gh-chip">
          🌸 {state.blooms}
          {state.streak > 1 ? ` · ${state.streak} in a row` : ''}
        </span>
        <span className={`gh-chip${left <= 10000 && started && !won ? ' is-low' : ''}`}>{Math.ceil(left / 1000)}s</span>
      </div>
      <div className="gh-bar" aria-hidden>
        <span style={{ '--p': left / state.durationMs } as CSSProperties} />
      </div>
      <div className="gh-pots" style={{ '--n': state.pots.length } as CSSProperties}>
        {state.pots.map((pot, i) => {
          const p = pot.plant;
          const flash = flashes[i];
          const wait = p ? p.waitedMs / p.patienceMs : 0;
          const inBand = !!p && p.level >= p.lo && p.level <= p.hi;
          const label = p ? `Pot ${i + 1}: ${Math.round(p.level * 100)}% full, band ${Math.round(p.lo * 100)}–${Math.round(p.hi * 100)}%${pot.watering ? ', watering' : ''}` : `Pot ${i + 1}: empty`;
          return (
            <button
              key={i}
              type="button"
              style={{ '--i': i } as CSSProperties}
              className={`gh-pot${pot.watering ? ' is-on' : ''}${inBand ? ' is-band' : ''}${!p ? ' is-empty' : ''}`}
              disabled={!started || won}
              aria-label={label}
              aria-pressed={pot.watering}
              onPointerDown={(e) => {
                if (e.button !== 0) return;
                e.preventDefault();
                onTap(i);
              }}
              onKeyDown={(e) => (e.key === 'Enter' || e.key === ' ') && (e.preventDefault(), onTap(i))}
            >
              <svg viewBox="0 0 100 170" aria-hidden>
                {/* Tap and stream */}
                <path d="M30 6 h34 v8 h-10 v8 h-10 v-8 h-14 z" className="gh-faucet" />
                {/* Pot */}
                <path d="M18 34 h64 l-7 128 h-50 z" className="gh-clay" />
                <rect x="34" y={TOP} width="32" height={H} rx="5" className="gh-glass" />
                {p && <rect x="34" y={y(p.hi)} width="32" height={(p.hi - p.lo) * H} className="gh-band" />}
                {p && <rect x="34" y={y(p.level)} width="32" height={p.level * H} rx="3" className="gh-water" />}
                {pot.watering && <rect x="46" y="22" width="4" height={y(p?.level ?? 0) - 22} className="gh-stream" />}
                {p && <line x1="28" x2="72" y1={y(p.lo)} y2={y(p.lo)} className="gh-mark" />}
                {p && <line x1="28" x2="72" y1={y(p.hi)} y2={y(p.hi)} className="gh-mark" />}
                {/* Plant: browns as its patience runs out */}
                {p && (
                  <g className="gh-plant" style={{ '--wilt': Math.min(1, wait) } as CSSProperties}>
                    <path d="M50 34 v-10" />
                    <ellipse cx="43" cy="24" rx="7" ry="4" transform="rotate(-25 43 24)" />
                    <ellipse cx="57" cy="22" rx="7" ry="4" transform="rotate(25 57 22)" />
                  </g>
                )}
                {flash?.kind === 'bloom' && (
                  <g className="gh-flower" key={flash.atMs}>
                    {[0, 72, 144, 216, 288].map((a) => (
                      <circle key={a} cx={50 + 9 * Math.cos((a * Math.PI) / 180)} cy={22 + 9 * Math.sin((a * Math.PI) / 180)} r="6" />
                    ))}
                    <circle cx="50" cy="22" r="4" className="gh-centre" />
                  </g>
                )}
                {/* Patience ring, while waiting */}
                {p && !pot.watering && wait > 0 && <circle cx="86" cy="44" r="8" className="gh-patience" pathLength={1} style={{ strokeDashoffset: Math.min(1, wait) } as CSSProperties} />}
              </svg>
              <span className="gh-key">
                <kbd>{i + 1}</kbd> {pot.watering ? 'Stop' : 'Water'}
              </span>
              {flash && flash.kind !== 'start' && flash.kind !== 'stop' && (
                <span className={`gh-flash is-${flash.kind}`} key={flash.atMs}>
                  {FLASH_TEXT[flash.kind]}
                  {flash.points ? ` +${flash.points}` : ''}
                </span>
              )}
            </button>
          );
        })}
      </div>
      {won && summary && (
        <div className="gh-done">
          <strong>Time!</strong>
          <span className="small">
            {summary.blooms} bloom{summary.blooms === 1 ? '' : 's'} · {summary.drowned} drowned · {summary.wilted} wilted · best streak {summary.bestStreak}
          </span>
        </div>
      )}
      <p className="gh-hint muted small">Tap a pot (or press its number) to start watering and again to stop. Stop inside the green band to bloom. Waiting plants wilt; overfilled ones drown.</p>
    </div>
  );
}
