import { useEffect, useState } from 'react';

/**
 * Seconds left until `startAt` (a performance.now() time), rounded up, re-rendering as it ticks.
 * 0 once started; null when there is no start time.
 */
export function useCountdown(startAt: number | null): number | null {
  const left = () => (startAt == null ? null : Math.max(0, Math.ceil((startAt - performance.now()) / 1000)));
  const [value, setValue] = useState(left);
  useEffect(() => {
    setValue(left());
    if (startAt == null) return;
    let raf = 0;
    const tick = () => {
      const v = left();
      setValue(v);
      if (v !== 0) raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [startAt]);
  return value;
}
