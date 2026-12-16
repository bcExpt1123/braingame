import type { JSX } from 'react';
import type { ShapeKind } from './settings';

/*
 * Original, simple art for each shape, drawn upright in a 100×100 box around (0, 0) as a RIGHT one.
 * A left one is the same drawing mirrored. Main parts use .lr-body, small details .lr-detail.
 */

/** Back of a right hand, fingers up: the thumb is on the viewer's left. */
function Hand() {
  const fingers = [
    { x: -17, top: -33 },
    { x: -6, top: -40 },
    { x: 5, top: -37 },
    { x: 15, top: -27 },
  ];
  return (
    <>
      <rect className="lr-body" x={-13} y={28} width={27} height={20} rx={5} />
      <rect className="lr-body" x={-21} y={-10} width={42} height={44} rx={13} />
      {fingers.map((f) => (
        <g key={f.x}>
          <rect className="lr-body" x={f.x - 4.5} y={f.top} width={9.5} height={-f.top + 2} rx={4.75} />
          <rect className="lr-detail" x={f.x - 2.8} y={f.top + 2} width={6} height={7} rx={2.5} />
        </g>
      ))}
      <g transform="translate(-17 16) rotate(-40)">
        <rect className="lr-body" x={-5.5} y={-30} width={11} height={32} rx={5.5} />
        <rect className="lr-detail" x={-3.4} y={-28} width={6.8} height={7.5} rx={2.6} />
      </g>
    </>
  );
}

/** A right footprint seen from above, toes up: the big toe and the arch are on the viewer's left. */
function Foot() {
  const toes = [
    { x: -13, y: -32, r: 6.5 },
    { x: -2, y: -36, r: 4.4 },
    { x: 6.5, y: -34, r: 4 },
    { x: 13.5, y: -30, r: 3.5 },
    { x: 19, y: -24, r: 3 },
  ];
  return (
    <>
      <path
        className="lr-body"
        d="M -19 -14 C -17 -27 14 -26 18 -13 C 21 4 16 20 14 32 C 12 46 -11 46 -10 32 C -10 20 -4 12 -8 2 C -12 -6 -20 -5 -19 -14 Z"
      />
      {toes.map((t) => (
        <circle key={t.x} className="lr-body" cx={t.x} cy={t.y} r={t.r} />
      ))}
    </>
  );
}

/** A figure with a backpack seen from behind, raising its right arm (on the viewer's right). */
function Figure() {
  return (
    <>
      <rect className="lr-body" x={-10} y={4} width={8.5} height={38} rx={4} />
      <rect className="lr-body" x={1.5} y={4} width={8.5} height={38} rx={4} />
      <rect className="lr-hair" x={-11.5} y={39} width={11} height={7} rx={3.5} />
      <rect className="lr-hair" x={0.5} y={39} width={11} height={7} rx={3.5} />
      <line className="lr-limb" x1={-10} y1={-17} x2={-16} y2={10} />
      <line className="lr-limb" x1={10} y1={-17} x2={15} y2={-46} />
      <circle className="lr-body" cx={-16.5} cy={12} r={4.5} />
      <circle className="lr-body" cx={15.5} cy={-48} r={4.5} />
      <rect className="lr-body" x={-12} y={-22} width={24} height={32} rx={8} />
      <rect className="lr-detail" x={-7.5} y={-15} width={15} height={18} rx={4} />
      <circle className="lr-hair" cx={0} cy={-31} r={8.5} />
    </>
  );
}

/** An open-top car seen from above, front up, with the driver and steering wheel on the right. */
function Car() {
  return (
    <>
      <rect className="lr-body" x={-17} y={-40} width={34} height={80} rx={11} />
      <rect className="lr-light" x={-14} y={-39} width={8} height={4} rx={2} />
      <rect className="lr-light" x={6} y={-39} width={8} height={4} rx={2} />
      <rect className="lr-tail" x={-14} y={35.5} width={7} height={3.5} rx={1.5} />
      <rect className="lr-tail" x={7} y={35.5} width={7} height={3.5} rx={1.5} />
      <path className="lr-detail" d="M -13 -14 L 13 -14 L 11 -6 L -11 -6 Z" />
      <rect className="lr-cabin" x={-13} y={-4} width={26} height={30} rx={4} />
      <rect className="lr-seat" x={-11} y={6} width={9} height={12} rx={3} />
      <rect className="lr-seat" x={2} y={6} width={9} height={12} rx={3} />
      <circle className="lr-wheel" cx={6.5} cy={0.5} r={3.6} />
      <circle className="lr-hair" cx={6.5} cy={9} r={4} />
    </>
  );
}

const ART: Record<ShapeKind, () => JSX.Element> = { hand: Hand, foot: Foot, figure: Figure, car: Car };

/** The picture turned by `angle` degrees clockwise, mirrored left–right when it is a left one. */
export function Picture({ shape, angle, left, label }: { shape: ShapeKind; angle: number; left: boolean; label: string }) {
  const Art = ART[shape];
  return (
    <svg className={`lr-pic lr-pic-${shape}`} viewBox="-56 -56 112 112" role="img" aria-label={label}>
      <g transform={`rotate(${angle})${left ? ' scale(-1 1)' : ''}`}>
        <Art />
      </g>
    </svg>
  );
}
