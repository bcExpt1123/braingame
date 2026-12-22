import type { VehicleId } from './engine';

/** Side views facing right: the same body, wheels and nose; the sedan has a stepped trunk, the hatchback a sloped back. */
const BODY: Record<VehicleId, string> = {
  0: 'M-14 4L-14 -1L-8.5 -1.6L-5 -6L4 -6L8 -1.6L14 -0.6L14 4Z',
  1: 'M-14 4L-14 -1.6L-11.5 -6L4 -6L8 -1.6L14 -0.6L14 4Z',
};
const GLASS: Record<VehicleId, string> = {
  0: 'M-4.3 -5L-1 -5L-1 -1.9L-6.5 -1.9ZM0.2 -5L3.5 -5L6.3 -1.9L0.2 -1.9Z',
  1: 'M-10.6 -5L-1 -5L-1 -1.9L-12.4 -1.9ZM0.2 -5L3.5 -5L6.3 -1.9L0.2 -1.9Z',
};

export function Vehicle({ id, x = 0, y = 0, scale = 1, className = 'ce-vehicle' }: { id: VehicleId; x?: number; y?: number; scale?: number; className?: string }) {
  return (
    <g className={className} transform={`translate(${x} ${y}) scale(${scale})`}>
      <path className="ce-body" d={BODY[id]} />
      <path className="ce-glass" d={GLASS[id]} />
      <circle className="ce-wheel" cx="-8" cy="4" r="2.6" />
      <circle className="ce-wheel" cx="8" cy="4" r="2.6" />
    </g>
  );
}

/** The target sign: a yellow diamond with a dark dot. */
export function Sign({ x, y, r = 4.2, className = 'ce-sign' }: { x: number; y: number; r?: number; className?: string }) {
  return (
    <g className={className}>
      <path d={`M${x} ${y - r}L${x + r} ${y}L${x} ${y + r}L${x - r} ${y}Z`} />
      <circle cx={x} cy={y} r={r * 0.28} />
    </g>
  );
}

/** A grey distractor shape. */
export function Decoy({ x, y, kind }: { x: number; y: number; kind: number }) {
  const r = 3.4;
  if (kind === 0) return <path className="ce-decoy" d={`M${x} ${y - r}L${x + r} ${y + r * 0.8}L${x - r} ${y + r * 0.8}Z`} />;
  if (kind === 1) return <circle className="ce-decoy" cx={x} cy={y} r={r * 0.85} />;
  return <rect className="ce-decoy" x={x - r * 0.75} y={y - r * 0.75} width={r * 1.5} height={r * 1.5} />;
}

export function VehicleIcon({ id }: { id: VehicleId }) {
  return (
    <svg viewBox="-16 -8 32 15" width="88" height="42" aria-hidden>
      <Vehicle id={id} />
    </svg>
  );
}
