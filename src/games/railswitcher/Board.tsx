import type { CSSProperties } from 'react';
import { ENTRY_X, FIELD_W, pointOn, STATION_COLORS, STATION_MARKS, type RsState } from './engine';

export interface Flash {
  station: number;
  correct: boolean;
  n: number;
}

interface Props {
  state: RsState;
  active: boolean;
  finished: boolean;
  flashes: Record<number, Flash>;
  onFlip: (id: number) => void;
}

export function Board({ state: s, active, finished, flashes, onFlip }: Props) {
  const { net } = s;
  const H = net.height;
  const left = Math.max(0, s.durationMs - s.elapsedMs);
  const path = (id: number) => net.edges[id].points.map(([x, y], i) => `${i ? 'L' : 'M'}${x} ${y}`).join(' ');
  // A track is "live" when every switch on the way to it points along it.
  const live = new Set<number>([net.root]);
  const mark = (id: number) => {
    const nd = net.nodes[id];
    if (nd.kind !== 'switch') return;
    nd.children!.forEach((c, i) => {
      if (live.has(id) && s.setting[id] === i) live.add(c);
      mark(c);
    });
  };
  mark(net.root);

  return (
    <div className={`rs-board${finished ? ' is-won' : ''}`}>
      <div className="rs-top">
        <span className="rs-chip">✓ {s.delivered}</span>
        <span className="rs-chip is-bad">✗ {s.wrong}</span>
        <span className={`rs-chip${left <= 10000 && active ? ' is-low' : ''}`}>{Math.ceil(left / 1000)}s</span>
      </div>
      <svg className="rs-map" viewBox={`0 0 ${FIELD_W} ${H}`} role="img" aria-label="Rail network">
        {/* Tracks */}
        {net.nodes.map((nd) => (
          <g key={nd.id} className={`rs-track${live.has(nd.id) ? ' is-live' : ''}`}>
            <path d={path(nd.id)} className="rs-bed" />
            <path d={path(nd.id)} className="rs-rail" />
          </g>
        ))}
        {/* Entry tunnel */}
        {(() => {
          const y = net.nodes[net.root].y;
          return <path className="rs-tunnel" d={`M${ENTRY_X - 16} ${y + 16} V${y - 6} a14 14 0 0 1 28 0 V${y + 16} Z`} />;
        })()}
        {/* Stations */}
        {net.stations.map((id) => {
          const nd = net.nodes[id];
          const open = s.open.includes(nd.color);
          const f = flashes[id];
          return (
            <g key={id} className={`rs-station${open ? ' is-open' : ''}`} style={{ '--c': STATION_COLORS[nd.color] } as CSSProperties}>
              <rect x={nd.x - 4} y={nd.y - 17} width="44" height="34" rx="7" />
              <text x={nd.x + 18} y={nd.y + 6}>
                {open ? STATION_MARKS[nd.color] : '·'}
              </text>
              {f && (
                <text key={f.n} className={`rs-flash ${f.correct ? 'is-ok' : 'is-bad'}`} x={nd.x - 14} y={nd.y + 6}>
                  {f.correct ? '✓' : '✗'}
                </text>
              )}
            </g>
          );
        })}
        {/* Trains */}
        {s.trains.map((t) => {
          const e = net.edges[t.edge];
          const [x, y] = pointOn(e, t.dist);
          const [x2, y2] = pointOn(e, t.dist + 2);
          const ang = (Math.atan2(y2 - y, x2 - x) * 180) / Math.PI;
          return (
            <g key={t.id} className="rs-train" transform={`translate(${x} ${y}) rotate(${ang})`} style={{ '--c': STATION_COLORS[t.color] } as CSSProperties}>
              <rect x="-15" y="-9" width="26" height="18" rx="5" />
              <path d="M11 -9 L17 -5 L17 5 L11 9 Z" className="rs-nose" />
              <text x="-2" y="4.5" transform={`rotate(${-ang} -2 0)`}>
                {STATION_MARKS[t.color]}
              </text>
            </g>
          );
        })}
        {/* Switches, numbered for the keyboard */}
        {net.switches.map((id, k) => {
          const nd = net.nodes[id];
          const target = net.edges[nd.children![s.setting[id]]].points[1];
          const dx = target[0] - nd.x;
          const dy = target[1] - nd.y;
          const len = Math.hypot(dx, dy) || 1;
          return (
            <g
              key={id}
              className={`rs-switch${active ? '' : ' is-off'}`}
              role="button"
              aria-label={`Switch ${k + 1}: ${s.setting[id] === 0 ? 'upper' : 'lower'} branch`}
              onPointerDown={(e) => {
                e.preventDefault();
                onFlip(id);
              }}
            >
              <circle cx={nd.x} cy={nd.y} r="22" className="rs-hit" />
              <line x1={nd.x} y1={nd.y} x2={nd.x + (dx / len) * 22} y2={nd.y + (dy / len) * 22} className="rs-pointer" />
              <circle cx={nd.x} cy={nd.y} r="11" className="rs-knob" />
              <text x={nd.x} y={nd.y + 4}>
                {k + 1}
              </text>
            </g>
          );
        })}
      </svg>
      {finished ? (
        <p className="rs-done">
          Time! {s.delivered} train{s.delivered === 1 ? '' : 's'} home, {s.wrong} at the wrong station.
        </p>
      ) : (
        <p className="muted small rs-hint">Tap a switch (or press its number) to send trains the other way. Each train wants the station with its color and symbol. Grey stations open later.</p>
      )}
    </div>
  );
}
