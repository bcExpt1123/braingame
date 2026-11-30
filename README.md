# Brain Games

A client-only collection of brain-training games (Vite + React + TypeScript). There is no server: settings, session logs and scores are stored in the browser's localStorage.

```bash
pnpm install
pnpm dev        # http://localhost:5173
pnpm test       # unit tests (engines, scoring, search)
pnpm build      # static site in dist/ (hash routing, works from any static host)
```

## Games

| Game | Category | Modes and settings | Score |
|---|---|---|---|
| Concentration | Memory | **Time mode** (scored by how long you take) or **Count mode** (scored by how many cards you click). Board N×N (2–10, default 6×6 = 18 pairs). Content: numbers, letters, letter + number, symbols. | 100 per pair, plus or minus a speed or click-efficiency bonus against par, × content multiplier |
| Minesweeper | Logic | Beginner, Intermediate, Expert or Custom. The first click is always safe. | Cells cleared + 10 × 3BV for a solve + speed bonus (3BV/s), × mine density |

Every game page has Start / Pause / Resume / Stop. Pause blurs the board, and hiding the tab pauses automatically. Each page also shows a live session log, the best scores, and a "How scoring works" panel.

## Structure

```
src/core/            shared, game-agnostic
  games/             GameDefinition type, registry, categories, search
  session/           useGameSession (status machine + stopwatch + logging)
  logging/           localStorage log store (braingame:logs:v1), hooks, event formatting
  scoring/           ScoreBreakdown type, buildScore, bestScores
  storage/ utils/
src/components/      GameShell, ControlBar, LogPanel, LogViewer, ScoreCard, BestScores, Confetti
src/pages/           Home (search and filters), Game, Logs
src/games/<id>/      one folder per game
```

## Adding a new game

1. Create `src/games/<id>/` with:
   - `settings.ts`: a settings type, `DEFAULT_SETTINGS`, `normalizeSettings(raw)` (validate and clamp stored data) and `describeSettings(s)`.
   - `engine.ts`: pure game logic plus `engine.test.ts`.
   - `score.ts`: a pure `score(settings, outcome) → ScoreBreakdown` (use `buildScore`), `scoringRules(settings)`, and tests.
   - `<Name>Game.tsx`: receives `GameProps` (`settings`, `status`, `log`, `setStats`, `finish`). Ignore input unless `status === 'running'`, call `log(type, data)` for every action, and call `finish({ result, stats })` once at the end. The shell computes the score with your `score()` function.
   - `SettingsForm.tsx`.
   - `index.ts`: `defineGame({ id, name, description, icon, category, tags, … })`, with an optional `formatEvent` for readable log lines.
2. Add it to `GAMES` in `src/core/games/registry.ts`.

The shell remounts the game component for every new board, so a game only manages the state of one round. Categories live in `src/core/games/categories.ts`; tags are free-form lowercase strings.

## CI/CD

- **CI** ([.github/workflows/ci.yml](.github/workflows/ci.yml)) runs on every pull request and on pushes to any branch except `master`: install (frozen lockfile), typecheck, unit tests, build.
- **Deploy** ([.github/workflows/deploy.yml](.github/workflows/deploy.yml)) runs on pushes to `master` (or manually). It reuses the CI workflow, uploads `dist/` and publishes it to GitHub Pages. Pages must be set to **Settings → Pages → Source: GitHub Actions**.
- The Vite `base` is `./` and routing uses hashes, so the site works under `https://<user>.github.io/<repo>/` without extra config.
- Dependabot opens monthly update PRs for npm packages and GitHub Actions.
