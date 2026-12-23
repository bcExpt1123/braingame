import { COLORS, type Look } from './engine';

const STAR = Array.from({ length: 10 }, (_, i) => {
  const r = i % 2 ? 17 : 40;
  const a = (Math.PI / 5) * i - Math.PI / 2;
  return `${(50 + r * Math.cos(a)).toFixed(1)},${(53 + r * Math.sin(a)).toFixed(1)}`;
}).join(' ');

export function LookShape({ look, className }: { look: Look; className?: string }) {
  const body = [
    <circle key="c" cx="50" cy="50" r="36" />,
    <rect key="s" x="16" y="16" width="68" height="68" rx="7" />,
    <polygon key="t" points="50,12 90,84 10,84" strokeLinejoin="round" />,
    <polygon key="st" points={STAR} strokeLinejoin="round" />,
  ][look.shape];
  return (
    <svg className={`ss-shape${className ? ` ${className}` : ''}`} data-color={COLORS[look.color]} viewBox="0 0 100 100" aria-hidden>
      {body}
    </svg>
  );
}
