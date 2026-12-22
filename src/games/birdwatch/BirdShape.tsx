import { colorHex, type BirdLook } from './engine';

/** One bird drawn around (0, 0), about 80 units wide, facing right unless flipped. */
export function BirdShape({ look, x, y, className }: { look: BirdLook; x: number; y: number; className?: string }) {
  const fill = colorHex(look.color);
  return (
    <g className={className} transform={`translate(${x.toFixed(1)} ${y.toFixed(1)}) scale(${look.right ? 1 : -1} 1)`} aria-hidden>
      <polygon points="-24,0 -40,-10 -38,9" fill={fill} />
      <ellipse cx={-4} cy={2} rx={24} ry={13} fill={fill} />
      <circle cx={20} cy={-8} r={10} fill={fill} />
      <polygon points="29,-11 39,-7 29,-3" fill="#f4a63a" />
      <circle cx={23} cy={-10} r={2.2} fill="#1e293b" />
      {look.wingsUp ? (
        <>
          <path d="M-14,-2 L6,-2 L-10,-30 Z" fill={fill} />
          <path d="M-14,-2 L6,-2 L-10,-30 Z" fill="#000" opacity={0.22} />
        </>
      ) : (
        <>
          <path d="M-14,4 L6,4 L-8,26 Z" fill={fill} />
          <path d="M-14,4 L6,4 L-8,26 Z" fill="#000" opacity={0.22} />
        </>
      )}
    </g>
  );
}
