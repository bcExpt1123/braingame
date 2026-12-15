import { Link, useSearchParams } from 'react-router-dom';
import { CATEGORIES, CATEGORY_IDS, isCategory, type GameCategory } from '../core/games/categories';
import { GAMES } from '../core/games/registry';
import { allTags, searchGames } from '../core/games/search';
import { bestScores } from '../core/scoring/bestScores';
import { useSessions } from '../core/logging/useSessions';
import { GamePage } from '../routes';

const REPO_URL = 'https://github.com/bcExpt1123/braingame';

export function HomePage() {
  const [params, setParams] = useSearchParams();
  const q = params.get('q') ?? '';
  const catParam = params.get('cat');
  const category: GameCategory | null = isCategory(catParam) ? catParam : null;
  const tags = (params.get('tags') ?? '').split(',').filter(Boolean);
  const sessions = useSessions();

  const update = (next: { q?: string; cat?: GameCategory | null; tags?: string[] }) => {
    const p = new URLSearchParams(params);
    const set = (k: string, v: string | null | undefined) => (v ? p.set(k, v) : p.delete(k));
    if ('q' in next) set('q', next.q);
    if ('cat' in next) set('cat', next.cat);
    if ('tags' in next) set('tags', next.tags?.join(','));
    setParams(p, { replace: true });
  };
  const toggleTag = (t: string) => update({ tags: tags.includes(t) ? tags.filter((x) => x !== t) : [...tags, t] });

  const results = searchGames(GAMES, { q, category, tags });
  const tagList = allTags(GAMES);
  const anyFilter = q || category || tags.length > 0;
  // Warm the game page and that game's board chunk when the user shows intent to open it.
  const preload = (g: (typeof GAMES)[number]) => () => {
    void GamePage.preload().catch(() => {});
    void g.preload?.().catch(() => {});
  };

  return (
    <div className="home">
      <section className="hero">
        <h1>Brain Games</h1>
        <p className="muted">Short games that train memory, attention and logic. Everything runs and is saved in your browser.</p>
        <nav className="github-links small" aria-label="GitHub">
          <a href={REPO_URL} target="_blank" rel="noreferrer">GitHub</a>
          <a href={`${REPO_URL}/issues`} target="_blank" rel="noreferrer">Issues</a>
          <a href={`${REPO_URL}/issues/new/choose`} target="_blank" rel="noreferrer">Report a bug / suggest a game</a>
          <a href={`${REPO_URL}/pulls`} target="_blank" rel="noreferrer">Pull requests</a>
        </nav>
      </section>

      <div className="search">
        <input
          type="search"
          placeholder="Search games, categories or tags…"
          value={q}
          onChange={(e) => update({ q: e.target.value })}
          aria-label="Search games"
        />
      </div>

      <div className="chips" role="group" aria-label="Categories">
        <button className={`chip${!category ? ' active' : ''}`} onClick={() => update({ cat: null })}>All</button>
        {CATEGORY_IDS.map((id) => {
          const count = GAMES.filter((g) => g.category === id).length;
          return (
            <button
              key={id}
              className={`chip${category === id ? ' active' : ''}`}
              onClick={() => update({ cat: category === id ? null : id })}
              disabled={count === 0}
            >
              {CATEGORIES[id].icon} {CATEGORIES[id].label} <span className="muted">{count}</span>
            </button>
          );
        })}
      </div>
      <div className="chips" role="group" aria-label="Tags">
        {tagList.map(({ tag }) => (
          <button key={tag} className={`chip chip-tag${tags.includes(tag) ? ' active' : ''}`} onClick={() => toggleTag(tag)}>
            #{tag}
          </button>
        ))}
        {anyFilter && (
          <button className="chip clear" onClick={() => update({ q: '', cat: null, tags: [] })}>Clear filters</button>
        )}
      </div>

      {results.length === 0 ? (
        <p className="muted empty">No games match. Try other words or clear the filters.</p>
      ) : (
        <div className="game-grid">
          {results.map((g) => {
            const best = bestScores(sessions, g.id, 1)[0];
            const played = sessions.filter((s) => s.gameId === g.id).length;
            return (
              <article key={g.id} className="game-card" onPointerEnter={preload(g)} onFocus={preload(g)}>
                <Link to={`/game/${g.id}`} className="game-card-main">
                  <span className="game-icon" aria-hidden>{g.icon}</span>
                  <h2>{g.name}</h2>
                  <p className="muted">{g.description}</p>
                </Link>
                <div className="chips">
                  <button className="chip" onClick={() => update({ cat: g.category })}>
                    {CATEGORIES[g.category].icon} {CATEGORIES[g.category].label}
                  </button>
                  {g.tags.map((t) => (
                    <button key={t} className={`chip chip-tag${tags.includes(t) ? ' active' : ''}`} onClick={() => toggleTag(t)}>
                      #{t}
                    </button>
                  ))}
                </div>
                <div className="game-card-foot muted small">
                  <span>{played} sessions</span>
                  <span>Best: {best ? best.score.toLocaleString() : '—'}</span>
                  <Link to={`/game/${g.id}`} className="btn primary small">Play</Link>
                </div>
              </article>
            );
          })}
        </div>
      )}
    </div>
  );
}
