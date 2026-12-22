import { memo, type ReactNode } from 'react';
import { DARK_FROM, HAIR, Hair, Nose, SHAPES, SKIN } from '../facerecall/FaceSvg';
import type { Expression, Person } from './engine';

/**
 * Brows, eyes and mouth of each expression. For brows, `inner` and `outer` are how far each end sits from the
 * resting height (up is negative); `arch` bends the middle up. `lid` is how much of the eye the upper lid covers.
 */
interface Look {
  brow: { inner: number; outer: number; arch?: number };
  /** Only for one-sided brows: the brow on the right of the picture. */
  brow2?: Look['brow'];
  eye: { rx: number; ry: number; pupil: number; lid?: number; lower?: number };
  mouth: 'grin' | 'frown' | 'gritted' | 'round' | 'gasp' | 'sneer' | 'flat' | 'smirk' | 'yawn' | 'wavy';
  wrinkle?: boolean;
}

const LOOKS: Record<Expression, Look> = {
  happy: { brow: { inner: -1, outer: 0, arch: 4 }, eye: { rx: 6, ry: 5, pupil: 3, lower: 0.35 }, mouth: 'grin' },
  sad: { brow: { inner: -6, outer: 3 }, eye: { rx: 5.5, ry: 4.6, pupil: 2.8, lid: 0.35 }, mouth: 'frown' },
  angry: { brow: { inner: 5, outer: -5 }, eye: { rx: 6, ry: 4.4, pupil: 2.6, lid: 0.3 }, mouth: 'gritted' },
  surprised: { brow: { inner: -7, outer: -6, arch: 5 }, eye: { rx: 6.6, ry: 7.4, pupil: 3 }, mouth: 'round' },
  scared: { brow: { inner: -9, outer: -2 }, eye: { rx: 6.6, ry: 7.2, pupil: 1.7 }, mouth: 'gasp' },
  disgusted: { brow: { inner: 4, outer: 0 }, eye: { rx: 6, ry: 4, pupil: 2.4, lid: 0.25, lower: 0.4 }, mouth: 'sneer', wrinkle: true },
  calm: { brow: { inner: 0, outer: 0, arch: 2 }, eye: { rx: 5.6, ry: 4.8, pupil: 3 }, mouth: 'flat' },
  smug: { brow: { inner: 1, outer: 1 }, brow2: { inner: -5, outer: -5, arch: 4 }, eye: { rx: 6, ry: 4.6, pupil: 2.8, lid: 0.45 }, mouth: 'smirk' },
  sleepy: { brow: { inner: -1, outer: 2, arch: 1 }, eye: { rx: 6, ry: 4.6, pupil: 2.8, lid: 0.78 }, mouth: 'yawn' },
  worried: { brow: { inner: -6, outer: 1 }, eye: { rx: 5.8, ry: 5.6, pupil: 2.8 }, mouth: 'wavy' },
};

const CX = 60;
const CY = 66;
const EYE_GAP = 13;
/** A little lower than in Face Recall, so raised brows stay clear of the fringe. */
const EYE_Y = CY + 1;
const INK = '#1f1d24';

function Eye({ x, eye, skin, id }: { x: number; eye: Look['eye']; skin: string; id: string }) {
  const { rx, ry, pupil, lid = 0, lower = 0 } = eye;
  const top = EYE_Y - ry;
  return (
    <g>
      <clipPath id={id}>
        <ellipse cx={x} cy={EYE_Y} rx={rx} ry={ry} />
      </clipPath>
      <ellipse cx={x} cy={EYE_Y} rx={rx} ry={ry} fill="#fff" />
      <g clipPath={`url(#${id})`}>
        <circle cx={x} cy={EYE_Y + (lid - lower) * 1.5} r={pupil} fill={INK} />
        {lid > 0 && <rect x={x - rx} y={top} width={rx * 2} height={ry * 2 * lid} fill={skin} />}
        {lower > 0 && <ellipse cx={x} cy={EYE_Y + ry * 2 - ry * lower} rx={rx * 1.4} ry={ry} fill={skin} />}
      </g>
      <ellipse cx={x} cy={EYE_Y} rx={rx} ry={ry} fill="none" stroke={INK} strokeWidth={1} />
      {lid > 0 && <line x1={x - rx} y1={top + ry * 2 * lid} x2={x + rx} y2={top + ry * 2 * lid} stroke={INK} strokeWidth={1.8} strokeLinecap="round" />}
    </g>
  );
}

/** `side` −1 is the brow on the left of the picture: its inner end points right. */
function Brow({ x, side, brow, skin }: { x: number; side: -1 | 1; brow: Look['brow']; skin: string }) {
  const y = EYE_Y - 11;
  const innerX = x - side * 8;
  const outerX = x + side * 8;
  const midY = y + (brow.inner + brow.outer) / 2 - (brow.arch ?? 0) * 1.6;
  const d = `M${innerX} ${y + brow.inner} Q${x} ${midY} ${outerX} ${y + brow.outer}`;
  return (
    <g fill="none" strokeLinecap="round">
      {/* A skin-colored edge keeps the brow readable where it meets dark hair. */}
      <path d={d} stroke={skin} strokeWidth={7.5} />
      <path d={d} stroke="#140e0c" strokeWidth={3} />
    </g>
  );
}

function Mouth({ kind, lip }: { kind: Look['mouth']; lip: string }): ReactNode {
  const x = CX;
  const y = CY + 24;
  const line = { stroke: lip, strokeWidth: 2.8, fill: 'none', strokeLinecap: 'round' as const, strokeLinejoin: 'round' as const };
  const open = { stroke: lip, strokeWidth: 2.2, fill: '#4a1520', strokeLinejoin: 'round' as const };
  switch (kind) {
    case 'grin':
      return (
        <g>
          <path d={`M${x - 14} ${y - 4} Q${x} ${y - 1} ${x + 14} ${y - 4} Q${x + 10} ${y + 10} ${x} ${y + 10} Q${x - 10} ${y + 10} ${x - 14} ${y - 4}Z`} {...open} />
          <path d={`M${x - 11} ${y - 2.4} Q${x} ${y} ${x + 11} ${y - 2.4} L${x + 9} ${y + 1.6} Q${x} ${y + 3.4} ${x - 9} ${y + 1.6}Z`} fill="#fff" />
        </g>
      );
    case 'frown':
      return <path d={`M${x - 11} ${y + 6} Q${x} ${y - 7} ${x + 11} ${y + 6}`} {...line} />;
    case 'gritted':
      return (
        <g>
          <rect x={x - 12} y={y - 4} width={24} height={9} rx={3} fill="#fff" stroke={lip} strokeWidth={2.2} />
          <path d={`M${x - 12} ${y + 0.5} H${x + 12} M${x - 6} ${y - 4} V${y + 5} M${x} ${y - 4} V${y + 5} M${x + 6} ${y - 4} V${y + 5}`} stroke={lip} strokeWidth={1} />
        </g>
      );
    case 'round':
      return <ellipse cx={x} cy={y + 2} rx={6.5} ry={8.5} {...open} />;
    case 'gasp':
      // Pulled wide and down at the corners, teeth showing.
      return (
        <g>
          <path d={`M${x - 14} ${y + 7} Q${x - 10} ${y - 5} ${x} ${y - 5} Q${x + 10} ${y - 5} ${x + 14} ${y + 7} Q${x} ${y + 3} ${x - 14} ${y + 7}Z`} {...open} />
          <path d={`M${x - 8} ${y - 2.6} Q${x} ${y - 4.6} ${x + 8} ${y - 2.6} L${x + 8} ${y} Q${x} ${y - 1} ${x - 8} ${y}Z`} fill="#fff" />
        </g>
      );
    case 'sneer':
      // One side of the upper lip pulled up, tongue out.
      return (
        <g>
          <path d={`M${x - 12} ${y + 4} Q${x - 6} ${y - 1} ${x} ${y + 1} Q${x + 6} ${y - 6} ${x + 12} ${y - 3} Q${x + 10} ${y + 5} ${x} ${y + 5} Q${x - 6} ${y + 5} ${x - 12} ${y + 4}Z`} {...open} />
          <path d={`M${x - 5} ${y + 4} V${y + 8} Q${x} ${y + 14} ${x + 5} ${y + 8} V${y + 4}Z`} fill="#e8788a" stroke={lip} strokeWidth={1.4} />
        </g>
      );
    case 'flat':
      return <path d={`M${x - 9} ${y} H${x + 9}`} {...line} />;
    case 'smirk':
      return <path d={`M${x - 10} ${y + 2} Q${x + 3} ${y + 5} ${x + 12} ${y - 5}`} {...line} />;
    case 'yawn':
      return <ellipse cx={x} cy={y + 1} rx={4} ry={2.8} {...open} />;
    case 'wavy':
      return <path d={`M${x - 11} ${y + 2} q3.7 -5 7.3 0 t7.3 0 t7.3 0`} {...line} />;
  }
}

/** A person (hair, skin, head shape, nose) with an expression, drawn from simple shapes. `id` must be unique on the page. */
export const EmotionFace = memo(function EmotionFace({ person, expression, id, label }: { person: Person; expression: Expression; id: string; label?: string }) {
  const shape = SHAPES[person.shape] ?? SHAPES[0];
  const skin = SKIN[person.skin] ?? SKIN[0];
  const hair = HAIR[person.hairColor] ?? HAIR[0];
  const dark = person.skin >= DARK_FROM;
  const look = LOOKS[expression];
  const lip = dark ? '#f0b8a8' : '#7a3036';
  const crease = dark ? 'rgba(255,225,200,.6)' : 'rgba(60,30,20,.55)';
  return (
    <svg viewBox="0 0 120 130" className="fm-face" role={label ? 'img' : undefined} aria-label={label} aria-hidden={label ? undefined : true}>
      {person.hair === 2 && <Hair style={2} color={hair} shape={shape} dx={0} />}
      <path d={`M${CX - 16} 118 Q${CX} 104 ${CX + 16} 118 L${CX + 40} 130 L${CX - 40} 130Z`} fill={skin} opacity={0.9} />
      <ellipse cx={CX + shape.rx - 1} cy={CY} rx={5} ry={8} fill={skin} />
      <ellipse cx={CX - shape.rx + 1} cy={CY} rx={5} ry={8} fill={skin} />
      {shape.r ? (
        <rect x={CX - shape.rx} y={CY - shape.ry} width={shape.rx * 2} height={shape.ry * 2} rx={shape.r} fill={skin} />
      ) : (
        <ellipse cx={CX} cy={CY} rx={shape.rx} ry={shape.ry} fill={skin} />
      )}
      {person.hair !== 2 && <Hair style={person.hair} color={hair} shape={shape} dx={0} />}
      <Brow x={CX - EYE_GAP} side={-1} brow={look.brow} skin={skin} />
      <Brow x={CX + EYE_GAP} side={1} brow={look.brow2 ?? look.brow} skin={skin} />
      <Eye x={CX - EYE_GAP} eye={look.eye} skin={skin} id={`${id}-l`} />
      <Eye x={CX + EYE_GAP} eye={look.eye} skin={skin} id={`${id}-r`} />
      <Nose x={CX} y={CY + 12} style={person.nose} dark={dark} />
      {look.wrinkle && <path d={`M${CX - 5} ${CY + 3} L${CX - 2} ${CY + 5} M${CX + 5} ${CY + 3} L${CX + 2} ${CY + 5}`} stroke={crease} strokeWidth={1.8} strokeLinecap="round" />}
      <Mouth kind={look.mouth} lip={lip} />
    </svg>
  );
});
