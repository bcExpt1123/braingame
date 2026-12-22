import { useEffect, useRef } from 'react';
import { drawRings } from '../ripplesweeps/draw';
import { DirIcon } from '../ripplesweeps/Preview';
import { PALETTES, SPACINGS, type Pattern } from './engine';

const reduced = () => typeof window !== 'undefined' && !!window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;

/** One pattern as a small moving disc, or with reduced motion a still frame with direction arrows. */
export function RingTile({ pattern }: { pattern: Pattern }) {
  const ref = useRef<HTMLCanvasElement>(null);
  const still = reduced();
  useEffect(() => {
    const c = ref.current;
    if (!c) return;
    const draw = (ms: number) => drawRings(c, PALETTES[pattern.palette].colors, pattern.dir, ms, SPACINGS[pattern.spacing]);
    if (still) {
      draw(0);
      return;
    }
    let raf = 0;
    const t0 = performance.now();
    const loop = () => {
      draw((performance.now() - t0) * 0.5);
      raf = requestAnimationFrame(loop);
    };
    raf = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(raf);
  }, [pattern, still]);
  return (
    <span className="so-tile-disc">
      <canvas ref={ref} />
      {still && <DirIcon dir={pattern.dir} className="so-tile-arrows" />}
    </span>
  );
}
