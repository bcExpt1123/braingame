import type { CSSProperties, ReactNode } from 'react';
import './letters.css';

/**
 * A letter placed by its center inside a positioned field. `x` and `y` are shares of the half width
 * from the middle (−1 … 1). Shared with Tight Letters.
 */
export function FieldLetter({ x, y, size, className, children, style }: { x: number; y: number; size: number; className?: string; children: ReactNode; style?: CSSProperties }) {
  return (
    <span className={`fl-letter${className ? ` ${className}` : ''}`} style={{ left: `${50 + x * 50}%`, top: `${50 + y * 50}%`, fontSize: size, ...style }}>
      {children}
    </span>
  );
}
