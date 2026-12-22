import { memo } from 'react';
import type { Face, View } from './engine';

// Our own palettes, chosen to read clearly in light and dark themes.
export const SKIN = ['#f6d7bf', '#eac09a', '#d7a27a', '#b97f57', '#946140', '#704a32'];
/** Skins from this index on get lighter nose and lip lines so they stay visible. */
export const DARK_FROM = 4;
export const HAIR = ['#140e0c', '#6b4a2f', '#b5793c', '#e2c27a', '#9a9a9f'];
/** Face outline half-widths and heights: oval, round, long, square-ish. */
export const SHAPES: { rx: number; ry: number; r: number }[] = [
  { rx: 30, ry: 38, r: 0 },
  { rx: 34, ry: 35, r: 0 },
  { rx: 27, ry: 42, r: 0 },
  { rx: 32, ry: 37, r: 14 },
];

const CX = 60;
const CY = 66;

export function Hair({ style, color, shape, dx }: { style: number; color: string; shape: (typeof SHAPES)[number]; dx: number }) {
  const top = CY - shape.ry;
  const l = CX - shape.rx - 3 + dx * 0.4;
  const r = CX + shape.rx + 3 + dx * 0.4;
  switch (style) {
    case 0: // short crop
      return <path d={`M${l} ${CY - 8} Q${l} ${top - 8} ${CX + dx} ${top - 9} Q${r} ${top - 8} ${r} ${CY - 8} Q${CX + dx} ${top + 6} ${l} ${CY - 8}Z`} fill={color} />;
    case 1: // side part with sweep
      return <path d={`M${l} ${CY - 2} Q${l - 2} ${top - 10} ${CX + dx} ${top - 10} Q${r + 2} ${top - 8} ${r} ${CY - 4} Q${r - 4} ${top + 8} ${CX - 6 + dx} ${top + 10} Q${l + 8} ${top + 14} ${l} ${CY - 2}Z`} fill={color} />;
    case 2: // long, down past the ears
      return <path d={`M${l - 3} ${CY + 30} Q${l - 6} ${top - 12} ${CX + dx} ${top - 11} Q${r + 6} ${top - 12} ${r + 3} ${CY + 30} L${r - 5} ${CY + 30} Q${r - 2} ${top + 10} ${CX + dx} ${top + 6} Q${l + 2} ${top + 10} ${l + 5} ${CY + 30}Z`} fill={color} />;
    case 3: // curly top
      return (
        <g fill={color}>
          {[-2, -1, 0, 1, 2].map((i) => (
            <circle key={i} cx={CX + dx + i * (shape.rx / 2.4)} cy={top + 2 - (2 - Math.abs(i)) * 3} r={11} />
          ))}
        </g>
      );
    case 4: // bun on top
      return (
        <g fill={color}>
          <circle cx={CX + dx} cy={top - 10} r={10} />
          <path d={`M${l} ${CY - 6} Q${l} ${top - 4} ${CX + dx} ${top - 5} Q${r} ${top - 4} ${r} ${CY - 6} Q${CX + dx} ${top + 8} ${l} ${CY - 6}Z`} />
        </g>
      );
    default: // receding: hair at the sides only
      return (
        <g fill={color}>
          <path d={`M${l} ${CY + 4} Q${l - 1} ${top + 10} ${l + 10} ${top + 4} L${l + 8} ${CY - 6}Z`} />
          <path d={`M${r} ${CY + 4} Q${r + 1} ${top + 10} ${r - 10} ${top + 4} L${r - 8} ${CY - 6}Z`} />
        </g>
      );
  }
}

function Eye({ x, y, style }: { x: number; y: number; style: number }) {
  switch (style) {
    case 0:
      return (
        <g>
          <circle cx={x} cy={y} r={4.6} fill="#fff" />
          <circle cx={x} cy={y} r={3.2} fill="#1f1d24" />
        </g>
      );
    case 1:
      return (
        <g>
          <ellipse cx={x} cy={y} rx={6} ry={3.6} fill="#fff" stroke="#1f1d24" strokeWidth={1} />
          <circle cx={x} cy={y} r={2.4} fill="#1f1d24" />
        </g>
      );
    case 2:
      return <path d={`M${x - 5} ${y + 1} Q${x} ${y - 4} ${x + 5} ${y + 1}`} stroke="#1f1d24" strokeWidth={2.2} fill="none" strokeLinecap="round" />;
    default:
      return (
        <g>
          <ellipse cx={x} cy={y} rx={3.8} ry={5.4} fill="#fff" />
          <ellipse cx={x} cy={y} rx={2.4} ry={4} fill="#1f1d24" />
        </g>
      );
  }
}

function Brow({ x, y, style, side }: { x: number; y: number; style: number; side: -1 | 1 }) {
  const w = 7;
  switch (style) {
    case 0:
      return <line x1={x - w} y1={y} x2={x + w} y2={y} stroke="#140e0c" strokeWidth={2.4} strokeLinecap="round" />;
    case 1:
      return <path d={`M${x - w} ${y + 1} Q${x} ${y - 4} ${x + w} ${y + 1}`} stroke="#140e0c" strokeWidth={2.4} fill="none" strokeLinecap="round" />;
    case 2: // slanted down toward the middle
      return <line x1={x - w} y1={y - 2 * side} x2={x + w} y2={y + 2 * side} stroke="#140e0c" strokeWidth={2.4} strokeLinecap="round" />;
    default: // thick
      return <line x1={x - w} y1={y} x2={x + w} y2={y} stroke="#140e0c" strokeWidth={4.6} strokeLinecap="round" />;
  }
}

export function Nose({ x, y, style, dark }: { x: number; y: number; style: number; dark: boolean }) {
  const s = { stroke: dark ? 'rgba(255,225,200,.6)' : 'rgba(60,30,20,.55)', strokeWidth: 2, fill: 'none', strokeLinecap: 'round' as const };
  switch (style) {
    case 0:
      return <path d={`M${x} ${y - 9} L${x - 3} ${y + 2} L${x + 2} ${y + 3}`} {...s} />;
    case 1:
      return <path d={`M${x - 5} ${y + 2} Q${x} ${y + 6} ${x + 5} ${y + 2}`} {...s} />;
    case 2:
      return <ellipse cx={x} cy={y + 1} rx={4.5} ry={3.4} fill={dark ? 'rgba(255,225,200,.3)' : 'rgba(60,30,20,.22)'} />;
    default:
      return <path d={`M${x - 1} ${y - 11} Q${x - 6} ${y + 3} ${x} ${y + 4} Q${x + 4} ${y + 4} ${x + 5} ${y + 1}`} {...s} />;
  }
}

function Mouth({ x, y, style, smile, dark }: { x: number; y: number; style: number; smile: boolean; dark: boolean }) {
  const w = [9, 13, 7, 11][style] ?? 10;
  const curve = smile ? 6 : 0.5;
  const lip = dark ? (style === 3 ? '#f0a2a0' : '#e8b8a8') : style === 3 ? '#b4535b' : '#7a3a3a';
  if (style === 2) {
    // small, full lips
    return <ellipse cx={x} cy={y + (smile ? 1 : 0)} rx={w} ry={smile ? 4 : 2.6} fill={lip} />;
  }
  return <path d={`M${x - w} ${y} Q${x} ${y + curve * 2} ${x + w} ${y}`} stroke={lip} strokeWidth={style === 3 ? 4 : 2.6} fill="none" strokeLinecap="round" />;
}

/** A face drawn from simple shapes. A turned head moves the features toward one side and narrows the face. */
export const FaceSvg = memo(function FaceSvg({ face, view, label }: { face: Face; view: View; label?: string }) {
  const shape = SHAPES[face.shape] ?? SHAPES[0];
  const turn = view.turn;
  const dx = turn * 7;
  const rx = shape.rx * (turn ? 0.92 : 1);
  const skin = SKIN[face.skin] ?? SKIN[0];
  const dark = face.skin >= DARK_FROM;
  const hair = HAIR[face.hairColor] ?? HAIR[0];
  // Eye spacing depends on eye style a little, so eyes are part of who it is, not pose.
  const gap = face.eyes === 1 ? 13 : 12;
  const eyeY = CY - 4;
  const near = turn ? 0.85 : 1; // the far eye moves in a bit on a turned head
  const lx = CX + dx - gap * (turn > 0 ? near : 1);
  const rxEye = CX + dx + gap * (turn < 0 ? near : 1);
  const body = { rx, ry: shape.ry, r: shape.r };
  return (
    <svg viewBox="0 0 120 130" className="fr-face" role={label ? 'img' : undefined} aria-label={label} aria-hidden={label ? undefined : true}>
      {face.hair === 2 && <Hair style={2} color={hair} shape={body} dx={dx} />}
      <path d={`M${CX - 16} 118 Q${CX} 104 ${CX + 16} 118 L${CX + 40} 130 L${CX - 40} 130Z`} fill={skin} opacity={0.9} />
      {/* ears: on a turned head the far ear is hidden */}
      {turn <= 0 && <ellipse cx={CX + rx + dx * 0.3 - 1} cy={CY} rx={5} ry={8} fill={skin} />}
      {turn >= 0 && <ellipse cx={CX - rx + dx * 0.3 + 1} cy={CY} rx={5} ry={8} fill={skin} />}
      {shape.r ? (
        <rect x={CX - rx + dx * 0.3} y={CY - shape.ry} width={rx * 2} height={shape.ry * 2} rx={shape.r} fill={skin} />
      ) : (
        <ellipse cx={CX + dx * 0.3} cy={CY} rx={rx} ry={shape.ry} fill={skin} />
      )}
      {face.hair !== 2 && <Hair style={face.hair} color={hair} shape={body} dx={dx} />}
      <Brow x={lx} y={eyeY - 9} style={face.brows} side={1} />
      <Brow x={rxEye} y={eyeY - 9} style={face.brows} side={-1} />
      <Eye x={lx} y={eyeY} style={face.eyes} />
      <Eye x={rxEye} y={eyeY} style={face.eyes} />
      {view.glasses && (
        <g stroke="#3b3f58" strokeWidth={2} fill="rgba(170,200,255,.18)">
          <circle cx={lx} cy={eyeY} r={8} />
          <circle cx={rxEye} cy={eyeY} r={8} />
          <line x1={lx + 8} y1={eyeY} x2={rxEye - 8} y2={eyeY} />
        </g>
      )}
      <Nose x={CX + dx * 1.1} y={CY + 10} style={face.nose} dark={dark} />
      <Mouth x={CX + dx} y={CY + 22} style={face.mouth} smile={view.smile} dark={dark} />
    </svg>
  );
});
