import { useEffect, useRef } from 'react';
import type { Dir } from './engine';
import { drawRipple } from './draw';
import type { Contrast } from './settings';

const reduced = () => typeof window !== 'undefined' && !!window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;

/** Tutorial preview of one direction: moving rings, or with reduced motion a still frame with arrows. */
export function Preview({ dir, contrast }: { dir: Dir; contrast: Contrast }) {
  const ref = useRef<HTMLCanvasElement>(null);
  const still = reduced();
  useEffect(() => {
    const c = ref.current;
    if (!c) return;
    if (still) {
      drawRipple(c, contrast, dir, 0);
      return;
    }
    let raf = 0;
    const t0 = performance.now();
    const loop = () => {
      drawRipple(c, contrast, dir, (performance.now() - t0) * 0.6);
      raf = requestAnimationFrame(loop);
    };
    raf = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(raf);
  }, [dir, contrast, still]);
  return (
    <figure className="rs-preview">
      <div className="rs-preview-disc">
        <canvas ref={ref} />
        {still && <DirIcon dir={dir} className="rs-preview-arrows" />}
      </div>
      <figcaption>{dir === 'out' ? 'Outward' : 'Inward'}</figcaption>
    </figure>
  );
}

/** Four arrows pointing away from (out) or toward (in) the center. */
export function DirIcon({ dir, className }: { dir: Dir; className?: string }) {
  const arm = (rot: number) => (
    <g key={rot} transform={`rotate(${rot} 20 20)`}>
      {dir === 'out' ? <path d="M20 13 V3 M16 7 L20 3 L24 7" /> : <path d="M20 3 V13 M16 9 L20 13 L24 9" />}
    </g>
  );
  return (
    <svg viewBox="0 0 40 40" className={`rs-dir${className ? ` ${className}` : ''}`} aria-hidden>
      <circle cx={20} cy={20} r={3} />
      {[0, 90, 180, 270].map(arm)}
    </svg>
  );
}
