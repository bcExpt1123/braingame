import { describe, expect, it } from 'vitest';
import { allTags, searchGames, type Searchable } from './search';

const games: (Searchable & { id: string })[] = [
  { id: 'a', name: 'Concentration', description: 'Find pairs', category: 'memory', tags: ['pairs', 'grid'] },
  { id: 'b', name: 'Minesweeper', description: 'Clear the field', category: 'logic', tags: ['mines', 'grid'] },
];
const ids = (r: { id: string }[]) => r.map((g) => g.id);

describe('searchGames', () => {
  it('returns everything for an empty query', () => {
    expect(ids(searchGames(games, {}))).toEqual(['a', 'b']);
  });
  it('matches name, description, category label and tags', () => {
    expect(ids(searchGames(games, { q: 'mine' }))).toEqual(['b']);
    expect(ids(searchGames(games, { q: 'PAIRS' }))).toEqual(['a']);
    expect(ids(searchGames(games, { q: 'memory' }))).toEqual(['a']);
    expect(ids(searchGames(games, { q: 'field' }))).toEqual(['b']);
  });
  it('requires every word to match', () => {
    expect(ids(searchGames(games, { q: 'grid logic' }))).toEqual(['b']);
    expect(ids(searchGames(games, { q: 'grid nothing' }))).toEqual([]);
  });
  it('filters by category and tags', () => {
    expect(ids(searchGames(games, { category: 'logic' }))).toEqual(['b']);
    expect(ids(searchGames(games, { tags: ['grid'] }))).toEqual(['a', 'b']);
    expect(ids(searchGames(games, { tags: ['grid', 'pairs'] }))).toEqual(['a']);
  });
  it('combines text, category and tags', () => {
    expect(ids(searchGames(games, { q: 'grid', category: 'memory', tags: ['pairs'] }))).toEqual(['a']);
    expect(ids(searchGames(games, { q: 'mines', category: 'memory' }))).toEqual([]);
  });
});

describe('allTags', () => {
  it('counts and sorts tags', () => {
    expect(allTags(games)).toEqual([
      { tag: 'grid', count: 2 },
      { tag: 'mines', count: 1 },
      { tag: 'pairs', count: 1 },
    ]);
  });
});
