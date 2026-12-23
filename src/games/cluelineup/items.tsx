import { FACES } from '../matchback/cards';

/** The items to line up: each has its own color and shape, so neither alone is needed to tell them apart. */
export const ITEMS: readonly { name: string; color: string; face: number }[] = [
  { name: 'Red', color: '#e2453b', face: 0 },
  { name: 'Blue', color: '#2563eb', face: 1 },
  { name: 'Green', color: '#16a34a', face: 2 },
  { name: 'Yellow', color: '#d4a106', face: 3 },
  { name: 'Purple', color: '#7c3aed', face: 4 },
  { name: 'Orange', color: '#ea7317', face: 5 },
  { name: 'Pink', color: '#db2777', face: 6 },
];

export function ItemIcon({ item, className }: { item: number; className?: string }) {
  const it = ITEMS[item];
  return (
    <svg className={className} viewBox="0 0 100 100" aria-hidden style={{ fill: it.color }}>
      {FACES[it.face].shape}
    </svg>
  );
}
