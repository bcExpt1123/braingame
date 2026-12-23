import { useEffect, useRef, type CSSProperties, type FormEvent } from 'react';
import type { Answer, Summary, Walk } from './engine';
import { ROOMS, STOPS, roomName } from './house';
import { ITEMS } from './items';
import type { AnswerMode } from './settings';

export type Phase = 'hold' | 'study' | 'turn' | 'recall' | 'feedback' | 'done';

interface Props {
  walk: Walk;
  phase: Phase;
  /** Stop on screen: being studied or asked. */
  stop: number;
  asked: number;
  total: number;
  options: number[];
  answers: Answer[];
  last: Answer | null;
  mode: AnswerMode;
  summary: Summary | null;
  onPick: (item: number | null) => void;
  onType: (typed: string) => void;
}

const VERDICT_TEXT = { right: 'Right!', elsewhere: 'That was at another stop', wrong: 'Not this one' } as const;

export function Board({ walk, phase, stop, asked, total, options, answers, last, mode, summary, onPick, onType }: Props) {
  const input = useRef<HTMLInputElement | null>(null);
  useEffect(() => {
    if (phase === 'recall' && mode === 'type') input.current?.focus();
  }, [phase, mode, stop]);
  const n = walk.length;
  const stops = STOPS.slice(0, n);
  const won = phase === 'done';
  const verdictAt = new Map(answers.map((a) => [a.stop, a.verdict]));
  const submit = (e: FormEvent) => {
    e.preventDefault();
    if (!input.current) return;
    onType(input.current.value);
    input.current.value = '';
  };
  const s = STOPS[stop];
  return (
    <div className={`mw-board${won ? ' is-won' : ''}`}>
      <div className="mw-top">
        <span className="mw-chip">{phase === 'study' ? `Walk: stop ${stop + 1}/${n}` : phase === 'hold' ? `${n} stops` : `Walk back: ${Math.min(asked + (phase === 'feedback' || won ? 0 : 1), total)}/${total}`}</span>
      </div>
      <svg className="mw-map" viewBox="0 0 400 300" role="img" aria-label="Plan of the house with the route">
        {ROOMS.map((r) => (
          <g key={r.id}>
            <rect x={r.x} y={r.y} width={r.w} height={r.h} fill={r.color} className="mw-room" />
            <text x={r.x + r.w - 6} y={r.y + 14} className="mw-room-name">
              {r.name}
            </text>
          </g>
        ))}
        <polyline className="mw-route" points={stops.map((p) => `${p.x},${p.y}`).join(' ')} />
        {stops.map((p, i) => {
          const v = verdictAt.get(i);
          const current = (phase === 'study' || phase === 'recall' || phase === 'feedback') && i === stop;
          const showItem = (phase === 'study' && i === stop) || (phase === 'feedback' && i === stop) || won;
          const cls = ['mw-stop', current && 'is-current', phase === 'study' && i < stop && 'is-past', v && `is-${v}`].filter(Boolean).join(' ');
          return (
            <g key={i} className={cls} style={{ '--i': i } as CSSProperties}>
              <circle cx={p.x} cy={p.y} r={9} />
              <text x={p.x} y={p.y + 3.5} className="mw-num">
                {i + 1}
              </text>
              {showItem && (
                <text x={p.x} y={p.y - 14} className="mw-item">
                  {ITEMS[walk[i]].icon}
                </text>
              )}
            </g>
          );
        })}
      </svg>
      <div className="mw-card" key={`${phase}-${stop}`}>
        {phase === 'hold' && (
          <span className="mw-tip">
            <strong>Tip:</strong> at each stop, picture the item there doing something odd: a balloon tied to the front door, a snail crawling up the stairs. Big,
            silly and moving sticks best. Then walk the same route in your head to find each one. The house and route never change, so it gets easier every
            game.
          </span>
        )}
        {phase === 'study' && (
          <span className="mw-show">
            <span className="mw-where">
              {roomName(s.room)} · <strong>{s.name}</strong>
            </span>
            <span className="mw-big">
              <span aria-hidden>{ITEMS[walk[stop]].icon}</span> {ITEMS[walk[stop]].name}
            </span>
          </span>
        )}
        {phase === 'turn' && <span className="mw-where">Now walk the route again…</span>}
        {(phase === 'recall' || phase === 'feedback') && (
          <span className="mw-where">
            What was at the <strong>{s.name}</strong> ({roomName(s.room).toLowerCase()})?
          </span>
        )}
        {phase === 'feedback' && last && (
          <span className={`mw-verdict is-${last.verdict}`}>
            {VERDICT_TEXT[last.verdict]}
            {last.verdict !== 'right' && (
              <>
                {' '}
                · it was {ITEMS[walk[stop]].icon} {ITEMS[walk[stop]].name}
              </>
            )}
          </span>
        )}
        {won && summary && (
          <span className="mw-done">
            <strong>Done!</strong>
            <span className="small">
              {summary.right} of {summary.stops} right{summary.elsewhere ? ` · ${summary.elsewhere} at another stop` : ''}
            </span>
            <span className="mw-rooms">
              {summary.byRoom.map((g, i) => (
                <span key={g.room} style={{ '--i': i } as CSSProperties}>
                  {g.room} {g.right}/{g.total}
                </span>
              ))}
            </span>
          </span>
        )}
      </div>
      {phase === 'recall' && mode === 'pick' && (
        <div className="mw-options" role="group" aria-label="Choices">
          {options.map((it, i) => (
            <button key={it} type="button" className="btn mw-option" onClick={() => onPick(it)}>
              <kbd>{i + 1}</kbd>
              <span aria-hidden className="mw-ico">
                {ITEMS[it].icon}
              </span>
              {ITEMS[it].name}
            </button>
          ))}
        </div>
      )}
      {phase === 'recall' && mode === 'type' && (
        <form className="mw-type" onSubmit={submit}>
          <input ref={input} className="mw-input" aria-label="Item" placeholder="type the item" autoComplete="off" autoCapitalize="off" spellCheck={false} />
          <button type="submit" className="btn primary">
            Answer
          </button>
          <button type="button" className="btn" onClick={() => onPick(null)}>
            Don’t know
          </button>
        </form>
      )}
      {!won && <p className="mw-hint muted small">{mode === 'pick' ? 'Tap a choice or press 1–6.' : 'Type the item and press Enter; one typo is fine in longer names.'}</p>}
    </div>
  );
}
