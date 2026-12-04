import type { ReactNode } from 'react';

/** The symbols, each with its own shape and color so neither alone is needed to tell them apart. */
export interface SymbolDef {
  name: string;
  color: string;
  shape: ReactNode;
}

const star = (() => {
  const pts: string[] = [];
  for (let i = 0; i < 10; i++) {
    const r = i % 2 ? 19 : 42;
    const a = (Math.PI / 5) * i - Math.PI / 2;
    pts.push(`${(50 + r * Math.cos(a)).toFixed(1)},${(52 + r * Math.sin(a)).toFixed(1)}`);
  }
  return pts.join(' ');
})();

export const SYMBOLS: readonly SymbolDef[] = [
  { name: 'circle', color: 'var(--n1)', shape: <circle cx="50" cy="50" r="38" /> },
  { name: 'square', color: 'var(--n2)', shape: <rect x="14" y="14" width="72" height="72" rx="8" /> },
  { name: 'triangle', color: 'var(--n3)', shape: <polygon points="50,10 92,86 8,86" strokeLinejoin="round" /> },
  { name: 'diamond', color: 'var(--n4)', shape: <polygon points="50,6 92,50 50,94 8,50" /> },
  { name: 'star', color: 'var(--n5)', shape: <polygon points={star} /> },
  { name: 'cross', color: 'var(--n6)', shape: <polygon points="36,10 64,10 64,36 90,36 90,64 64,64 64,90 36,90 36,64 10,64 10,36 36,36" /> },
];

export function SymbolView({ id, className }: { id: number; className?: string }) {
  const s = SYMBOLS[id];
  return (
    <svg className={className} viewBox="0 0 100 100" role="img" aria-label={s.name} style={{ fill: s.color }}>
      {s.shape}
    </svg>
  );
}
