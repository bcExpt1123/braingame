import { SYMBOLS as BASE, type SymbolDef } from '../samelast/symbols';

/** Card faces: the six Same as Last? symbols plus two more, each its own shape and color. */
export const FACES: readonly SymbolDef[] = [
  ...BASE,
  { name: 'hexagon', color: 'var(--n7)', shape: <polygon points="50,8 87,29 87,71 50,92 13,71 13,29" /> },
  {
    name: 'ring',
    color: 'var(--n8)',
    shape: <path fillRule="evenodd" d="M50 10a40 40 0 1 0 0.01 0ZM50 30a20 20 0 1 1 -0.01 0Z" />,
  },
];

export function FaceView({ id, className }: { id: number; className?: string }) {
  const f = FACES[id];
  return (
    <svg className={className} viewBox="0 0 100 100" role="img" aria-label={f.name} style={{ fill: f.color }}>
      {f.shape}
    </svg>
  );
}
