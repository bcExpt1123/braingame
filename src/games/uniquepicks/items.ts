/** Twelve simple shapes, each drawn in two colors: 24 different items. Paths fit a 40×40 box. */
export const SHAPE_PATHS: Record<string, string> = {
  circle: 'M20 5a15 15 0 1 0 0.01 0Z',
  square: 'M7 7h26v26H7Z',
  triangle: 'M20 5L36 34H4Z',
  diamond: 'M20 3L37 20L20 37L3 20Z',
  star: 'M20 3l4.9 10.6 11.6 1.3-8.6 7.9 2.4 11.4L20 28.4 9.7 34.2l2.4-11.4-8.6-7.9 11.6-1.3Z',
  hexagon: 'M11 5h18l9 15-9 15H11L2 20Z',
  heart: 'M20 35C8 26 3 19 3 13a8 8 0 0 1 17-3 8 8 0 0 1 17 3c0 6-5 13-17 22Z',
  cross: 'M14 4h12v10h10v12H26v10H14V26H4V14h10Z',
  moon: 'M26 4a16 16 0 1 0 10 25A13 13 0 0 1 26 4Z',
  drop: 'M20 3C26 13 32 19 32 26a12 12 0 0 1-24 0c0-7 6-13 12-23Z',
  ring: 'M20 4a16 16 0 1 0 0.01 0ZM20 12a8 8 0 1 1-0.01 0Z',
  bolt: 'M23 2L6 23h11l-3 15 18-22H21Z',
};
export const SHAPE_IDS = Object.keys(SHAPE_PATHS);
export const COLORS = ['#4f6bed', '#e0573a', '#14a37f', '#c43da0'] as const;

export interface Item {
  id: number;
  shape: string;
  color: string;
  label: string;
}

const COLOR_NAMES = ['blue', 'red', 'green', 'pink'];

/** Item ids 0–23. Each shape comes in two colors that are far apart (blue/green or red/pink). */
export const ITEMS: Item[] = SHAPE_IDS.flatMap((shape, i) =>
  [0, 1].map((k) => {
    const c = (i % 2) + 2 * k;
    return { id: i * 2 + k, shape, color: COLORS[c], label: `${COLOR_NAMES[c]} ${shape}` };
  }),
);
