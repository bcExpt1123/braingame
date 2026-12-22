import type { ItemId } from './engine';

/** Simple pantry items drawn from basic shapes, in our own colors. */
export function ItemIcon({ item, size = 40 }: { item: ItemId; size?: number }) {
  return (
    <svg className={`pc-icon pc-${item}`} width={size} height={size} viewBox="0 0 40 40" aria-hidden>
      {item === 'tomato' && (
        <>
          <circle cx="20" cy="23" r="14" fill="#e04b3a" />
          <ellipse cx="14" cy="18" rx="4" ry="3" fill="#f2806f" />
          <path d="M20 10 l-6 -3 l4 5 l-5 2 l7 0 l4 3 l-1 -4 l6 -1 l-6 -2 l2 -5 z" fill="#3f9b4b" />
        </>
      )}
      {item === 'lemon' && (
        <>
          <ellipse cx="20" cy="21" rx="16" ry="11" fill="#f5c731" transform="rotate(-20 20 21)" />
          <ellipse cx="34" cy="15" rx="3" ry="2" fill="#e0a915" transform="rotate(-20 34 15)" />
          <ellipse cx="15" cy="18" rx="5" ry="2.5" fill="#fbe38b" transform="rotate(-20 15 18)" />
        </>
      )}
      {item === 'egg' && (
        <>
          <path d="M20 5 C10 5 7 20 7 25 C7 32 13 36 20 36 C27 36 33 32 33 25 C33 20 30 5 20 5 Z" fill="#fbf3df" stroke="#c9b48a" strokeWidth="2" />
          <ellipse cx="15" cy="17" rx="3" ry="5" fill="#ffffff" />
        </>
      )}
      {item === 'can' && (
        <>
          <rect x="9" y="6" width="22" height="29" rx="3" fill="#3b82c4" />
          <rect x="9" y="14" width="22" height="12" fill="#e8eef5" />
          <rect x="9" y="5" width="22" height="3" rx="1.5" fill="#9aa6b5" />
          <rect x="9" y="33" width="22" height="3" rx="1.5" fill="#9aa6b5" />
          <circle cx="20" cy="20" r="3.5" fill="#3b82c4" />
        </>
      )}
      {item === 'loaf' && (
        <>
          <path d="M5 32 L5 20 C5 9 35 9 35 20 L35 32 Z" fill="#c07a3a" />
          <path d="M8 31 L8 21 C8 13 32 13 32 21 L32 31 Z" fill="#e3a866" />
          <path d="M13 17 l3 5 M20 15 l2 6 M27 17 l1 5" stroke="#b06a2c" strokeWidth="2" strokeLinecap="round" />
        </>
      )}
    </svg>
  );
}
