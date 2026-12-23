import { COLORS, type Item } from './engine';

export const PAINT: Record<(typeof COLORS)[number], string> = {
  red: '#e0473a',
  blue: '#3f6fe0',
  green: '#1f9e6e',
  yellow: '#e8b923',
  purple: '#8b4fd8',
  orange: '#f07c24',
};

/** One shelf item in a 40 × 40 box, drawn from simple shapes. */
export function ItemGlyph({ item }: { item: Item }) {
  const fill = PAINT[COLORS[item.color]];
  const line = 'rgb(0 0 0 / .35)';
  const body = (() => {
    switch (item.object) {
      case 0: // cup
        return (
          <>
            <path d="M30 15a6 6 0 0 1 0 12" fill="none" stroke={fill} strokeWidth="3.5" />
            <path d="M9 11h22l-3 22H12Z" fill={fill} stroke={line} strokeWidth="1" />
          </>
        );
      case 1: // box
        return (
          <>
            <path d="M8 14l12-6 12 6v16l-12 6-12-6Z" fill={fill} stroke={line} strokeWidth="1" />
            <path d="M8 14l12 6 12-6M20 20v16" fill="none" stroke={line} strokeWidth="1" />
          </>
        );
      case 2: // ball
        return (
          <>
            <circle cx="20" cy="21" r="13" fill={fill} stroke={line} strokeWidth="1" />
            <path d="M8 18c8 4 16 4 24 0M10 28c7 3 13 3 20 0" fill="none" stroke="rgb(255 255 255 / .55)" strokeWidth="1.6" />
          </>
        );
      case 3: // bottle
        return <path d="M17 5h6v6l4 5v19a2 2 0 0 1-2 2H15a2 2 0 0 1-2-2V16l4-5Z" fill={fill} stroke={line} strokeWidth="1" />;
      case 4: // bag
        return (
          <>
            <path d="M14 14v-3a6 6 0 0 1 12 0v3" fill="none" stroke={line} strokeWidth="2" />
            <path d="M8 14h24l-2 22H10Z" fill={fill} stroke={line} strokeWidth="1" />
          </>
        );
      default: // book
        return (
          <>
            <rect x="10" y="7" width="20" height="27" rx="2" fill={fill} stroke={line} strokeWidth="1" />
            <path d="M14 7v27M17 13h10" stroke="rgb(255 255 255 / .55)" strokeWidth="1.6" />
          </>
        );
    }
  })();
  return (
    <svg viewBox="0 0 40 40" className="el-glyph" aria-hidden>
      {body}
    </svg>
  );
}
