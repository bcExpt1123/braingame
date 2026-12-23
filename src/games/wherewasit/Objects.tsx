/**
 * Our own simple objects, drawn from basic shapes in our own colors. Each is drawn around (0, 0)
 * inside a box of about ±10 units.
 */
export const OBJECTS = ['key', 'cup', 'star', 'leaf', 'bell', 'umbrella', 'fish', 'house', 'moon', 'mushroom', 'boat', 'tree', 'kite', 'apple'] as const;
export type ObjectId = (typeof OBJECTS)[number];

export const OBJECT_NAMES: Record<ObjectId, string> = {
  key: 'key', cup: 'cup', star: 'star', leaf: 'leaf', bell: 'bell', umbrella: 'umbrella', fish: 'fish', house: 'house', moon: 'moon',
  mushroom: 'mushroom', boat: 'boat', tree: 'tree', kite: 'kite', apple: 'apple',
};

export function ObjectShape({ id }: { id: ObjectId }) {
  switch (id) {
    case 'key':
      return (
        <g fill="none" stroke="#e8b52e" strokeWidth="2.6" strokeLinecap="round">
          <circle cx="-4.5" cy="0" r="4" />
          <path d="M-0.5 0 H9 M5 0 V3.5 M8 0 V2.8" />
        </g>
      );
    case 'cup':
      return (
        <g>
          <path d="M-7 -6 H5 L3.5 7 H-5.5 Z" fill="#2bb5a5" />
          <path d="M5 -3 C10 -3 10 3.5 4.3 3.5" fill="none" stroke="#2bb5a5" strokeWidth="2.2" />
          <path d="M-4 -8.5 C-3 -10 -5 -11 -4 -12.5 M0 -8.5 C1 -10 -1 -11 0 -12.5" fill="none" stroke="#9aa5c4" strokeWidth="1.2" strokeLinecap="round" />
        </g>
      );
    case 'star':
      return <path d="M0 -9.5 L2.8 -3 L9.5 -2.9 L4.3 1.6 L6 8.5 L0 4.7 L-6 8.5 L-4.3 1.6 L-9.5 -2.9 L-2.8 -3 Z" fill="#ffd23f" stroke="#e0a800" strokeWidth=".8" strokeLinejoin="round" />;
    case 'leaf':
      return (
        <g>
          <path d="M-8 8 C-9 -4 -2 -9 9 -9 C9 2 4 9 -8 8 Z" fill="#5bbf4f" />
          <path d="M-8 8 L5 -5" stroke="#2f7d2a" strokeWidth="1.3" strokeLinecap="round" />
        </g>
      );
    case 'bell':
      return (
        <g>
          <path d="M-7 5 C-7 -2 -5 -7.5 0 -7.5 C5 -7.5 7 -2 7 5 L8.5 6.5 H-8.5 Z" fill="#f28c28" />
          <circle cx="0" cy="8.4" r="1.9" fill="#b85f10" />
          <circle cx="0" cy="-8.6" r="1.4" fill="#b85f10" />
        </g>
      );
    case 'umbrella':
      return (
        <g>
          <path d="M-9.5 0 C-9.5 -6 -5 -9.5 0 -9.5 C5 -9.5 9.5 -6 9.5 0 C8 -1.6 6.5 -1.6 4.8 0 C3.2 -1.6 1.6 -1.6 0 0 C-1.6 -1.6 -3.2 -1.6 -4.8 0 C-6.5 -1.6 -8 -1.6 -9.5 0 Z" fill="#8e5bd6" />
          <path d="M0 0 V7 C0 9.5 -3.5 9.5 -3.5 7" fill="none" stroke="#5b3596" strokeWidth="1.6" strokeLinecap="round" />
        </g>
      );
    case 'fish':
      return (
        <g>
          <path d="M-5 0 C-2 -6 6 -6 9 0 C6 6 -2 6 -5 0 Z" fill="#3f8ee8" />
          <path d="M-5 0 L-10 -5 L-9 0 L-10 5 Z" fill="#3f8ee8" />
          <circle cx="5" cy="-1.2" r="1.1" fill="#fff" />
        </g>
      );
    case 'house':
      return (
        <g>
          <path d="M-8 -1 L0 -9 L8 -1 Z" fill="#d94c4c" />
          <rect x="-6.5" y="-1" width="13" height="9.5" fill="#f2e6d0" />
          <rect x="-1.8" y="3" width="3.6" height="5.5" fill="#8a5a33" />
        </g>
      );
    case 'moon':
      return <path d="M3 -9 A9.5 9.5 0 1 0 9 5.5 A7.5 7.5 0 1 1 3 -9 Z" fill="#c9c3f5" stroke="#8f86d6" strokeWidth=".8" />;
    case 'mushroom':
      return (
        <g>
          <path d="M-9 0 C-9 -6 -5 -9 0 -9 C5 -9 9 -6 9 0 Z" fill="#e2453b" />
          <rect x="-2.8" y="0" width="5.6" height="8" rx="1.6" fill="#f4ecdc" />
          <circle cx="-4" cy="-4.5" r="1.4" fill="#fff" />
          <circle cx="2.5" cy="-6" r="1.2" fill="#fff" />
          <circle cx="5" cy="-2.2" r="1" fill="#fff" />
        </g>
      );
    case 'boat':
      return (
        <g>
          <path d="M-9 3 H9 L6 8 H-6 Z" fill="#9b6b43" />
          <path d="M0 -9.5 V3 M0 -9 L7 1.5 H0" fill="#fff" stroke="#6f7894" strokeWidth="1" strokeLinejoin="round" />
        </g>
      );
    case 'tree':
      return (
        <g>
          <rect x="-1.6" y="2" width="3.2" height="7.5" fill="#8a5a33" />
          <circle cx="0" cy="-3" r="7" fill="#2f9e5b" />
        </g>
      );
    case 'kite':
      return (
        <g>
          <path d="M0 -9.5 L6.5 -2 L0 7 L-6.5 -2 Z" fill="#f06aa8" />
          <path d="M0 -9.5 V7 M-6.5 -2 H6.5" stroke="#b03a75" strokeWidth=".9" />
          <path d="M0 7 C2 8.5 -2 9 0 10.5" fill="none" stroke="#b03a75" strokeWidth=".9" />
        </g>
      );
    case 'apple':
      return (
        <g>
          <path d="M0 -4.5 C-4 -8 -9 -5 -8.5 1 C-8 6 -4 9.5 0 7.5 C4 9.5 8 6 8.5 1 C9 -5 4 -8 0 -4.5 Z" fill="#c9302c" />
          <path d="M0 -4.5 C0 -7 1 -8.5 2 -9.5" stroke="#6b4423" strokeWidth="1.2" fill="none" strokeLinecap="round" />
          <path d="M1.5 -7.5 C4 -10 7 -9 7.5 -7.5 C5 -6 3 -6 1.5 -7.5 Z" fill="#5bbf4f" />
        </g>
      );
  }
}
