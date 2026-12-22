import { gapPercent, type Frame, type Item, type Tally } from './engine';
import type { Feature } from './settings';

export interface Flash {
  kind: 'hit' | 'false' | 'miss';
  key: number;
  points?: number;
}

interface Props {
  frame: Frame;
  gap: number;
  feature: Feature;
  flash: Flash | null;
  tally: Tally;
  running: boolean;
  started: boolean;
  paused: boolean;
  won: boolean;
  onRespond: () => void;
}

const R = 7;

function ShapeAt({ item, x, y }: { item: Item; x: number; y: number }) {
  const fill = item.color;
  const t = `translate(${x} ${y})`;
  switch (item.shape) {
    case 'circle':
      return <circle cx={x} cy={y} r={R} fill={fill} />;
    case 'square':
      return <rect x={x - R * 0.88} y={y - R * 0.88} width={R * 1.76} height={R * 1.76} rx="1" fill={fill} />;
    case 'triangle':
      return <path transform={t} d={`M0 ${-R} L${R} ${R * 0.8} L${-R} ${R * 0.8} Z`} fill={fill} strokeLinejoin="round" />;
    case 'diamond':
      return <path transform={t} d={`M0 ${-R} L${R} 0 L0 ${R} L${-R} 0 Z`} fill={fill} />;
    case 'star': {
      const pts = Array.from({ length: 10 }, (_, i) => {
        const a = -Math.PI / 2 + (i * Math.PI) / 5;
        const rr = i % 2 ? R * 0.45 : R;
        return `${(rr * Math.cos(a)).toFixed(2)} ${(rr * Math.sin(a)).toFixed(2)}`;
      });
      return <path transform={t} d={`M${pts.join(' L')} Z`} fill={fill} />;
    }
    case 'hexagon': {
      const pts = Array.from({ length: 6 }, (_, i) => {
        const a = (i * Math.PI) / 3;
        return `${(R * Math.cos(a)).toFixed(2)} ${(R * Math.sin(a)).toFixed(2)}`;
      });
      return <path transform={t} d={`M${pts.join(' L')} Z`} fill={fill} />;
    }
  }
}

export function Board({ frame, gap, feature, flash, tally, running, started, paused, won, onRespond }: Props) {
  const d = gap * 50;
  const [pa, pb] = frame.axis === 'lr' ? [{ x: -d, y: 0 }, { x: d, y: 0 }] : [{ x: 0, y: -d }, { x: 0, y: d }];
  // The win bar opens to the widest gap caught (or the final gap if nothing was caught).
  const reach = tally.widestHit || gap;
  const what = feature === 'shape' ? 'shape' : feature === 'color' ? 'color' : 'shape and color';

  return (
    <div className={`bs-board${won ? ' is-won' : ''}`}>
      <div className={`bs-field-wrap${paused ? ' is-paused' : ''}`}>
        <svg className="bs-field" viewBox="-50 -50 100 100" role="img" aria-label="Field" onPointerDown={running ? onRespond : undefined}>
          <rect className="bs-ground" x="-50" y="-50" width="100" height="100" rx="4" />
          <line className="bs-guide" x1={frame.axis === 'lr' ? -48 : 0} y1={frame.axis === 'lr' ? 0 : -48} x2={frame.axis === 'lr' ? 48 : 0} y2={frame.axis === 'lr' ? 0 : 48} />
          {started && !won && (
            <g key={`${frame.a.shape}${frame.a.color}${frame.b.shape}${frame.b.color}${frame.axis}`} className="bs-pair">
              <ShapeAt item={frame.a} x={pa.x} y={pa.y} />
              <ShapeAt item={frame.b} x={pb.x} y={pb.y} />
            </g>
          )}
          <circle className="bs-fix" r="1.6" />
          {flash && running && (
            <g key={flash.key + flash.kind} className={`bs-flash is-${flash.kind}`}>
              {flash.kind === 'hit' ? (
                <>
                  <circle cx={pa.x} cy={pa.y} r={R + 3} />
                  <circle cx={pb.x} cy={pb.y} r={R + 3} />
                  <text y="-6">+{flash.points}</text>
                </>
              ) : flash.kind === 'false' ? (
                <circle r="5" />
              ) : (
                <text y="-6">missed</text>
              )}
            </g>
          )}
          {won && (
            <g className="bs-final">
              <line x1={-reach * 50} y1="0" x2={reach * 50} y2="0" />
              <circle cx={-reach * 50} cy="0" r="2.4" />
              <circle cx={reach * 50} cy="0" r="2.4" />
            </g>
          )}
        </svg>
      </div>
      <p className="bs-prompt" aria-live="polite">
        {!started ? (
          <>
            Press <strong>Start</strong>. Keep your eyes on the middle dot and press when the two {what === 'shape and color' ? 'shapes match in shape and color' : `shapes have the same ${what}`}.
          </>
        ) : won ? (
          <span className="bs-ok">
            {tally.hits} caught · {tally.misses} missed · {tally.falseAlarms} false · widest catch {tally.widestHit ? `${gapPercent(tally.widestHit)}%` : '—'}
          </span>
        ) : (
          <>Same {what}? Press Space, J or tap.</>
        )}
      </p>
      {!won && (
        <button type="button" className="btn primary bs-press" disabled={!running} onPointerDown={onRespond}>
          Match! <kbd>Space</kbd>
        </button>
      )}
    </div>
  );
}
