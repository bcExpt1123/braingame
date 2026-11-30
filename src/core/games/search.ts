import { CATEGORIES, type GameCategory } from './categories';

export interface Searchable {
  name: string;
  description: string;
  category: GameCategory;
  tags: string[];
}

export interface GameQuery {
  q?: string;
  category?: GameCategory | null;
  tags?: string[];
}

function haystack(game: Searchable): string {
  return [game.name, game.description, game.category, CATEGORIES[game.category].label, ...game.tags]
    .join(' ')
    .toLowerCase();
}

/** Text words must all match (name, description, category, tags); category and tags filter exactly. */
export function searchGames<T extends Searchable>(games: readonly T[], query: GameQuery): T[] {
  const words = (query.q ?? '').toLowerCase().split(/\s+/).filter(Boolean);
  const tags = query.tags ?? [];
  return games.filter((game) => {
    if (query.category && game.category !== query.category) return false;
    if (!tags.every((t) => game.tags.includes(t))) return false;
    if (words.length === 0) return true;
    const text = haystack(game);
    return words.every((w) => text.includes(w));
  });
}

/** Every tag with how many games use it, most common first. */
export function allTags(games: readonly Searchable[]): { tag: string; count: number }[] {
  const counts = new Map<string, number>();
  for (const g of games) for (const t of g.tags) counts.set(t, (counts.get(t) ?? 0) + 1);
  return [...counts.entries()]
    .map(([tag, count]) => ({ tag, count }))
    .sort((a, b) => b.count - a.count || a.tag.localeCompare(b.tag));
}
