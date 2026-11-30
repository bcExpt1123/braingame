# Changelog

All notable changes to this project are documented here. The format follows [Keep a Changelog](https://keepachangelog.com/en/1.1.0/), and versions follow [Semantic Versioning](https://semver.org/).

## [1.0.0] - 2026-11-30

First release. Live at https://trainbrain-game.web.app

### Games
- **Concentration** (Memory): uncover two cards at a time and find every pair.
  - Time mode (scored by how long you take) and Count mode (scored by how many cards you click).
  - N×N boards from 2×2 to 10×10 (default 6×6, 18 pairs).
  - Card content: numbers, letters, letter + number, or symbols.
- **Minesweeper** (Logic): Beginner, Intermediate, Expert or Custom boards. The first click is always safe; right-click or long-press flags a cell; clicking a satisfied number opens its neighbours.

### Platform
- Plugin-style game registry: each game lives in its own folder and is added with one line.
- Categories and tags for every game, with search and filters on the home page (kept in the URL).
- Shared controls: Start, Pause, Resume, Stop. Pause hides the board, and switching tabs pauses automatically.
- Scoring for every game, with a breakdown at the end of each game, best scores per game, and a "How scoring works" panel.
- Detailed session logs stored in the browser (localStorage): a live log on each game page, plus a Logs page with filters, sorting by score, JSON export and delete.
- Animations (card flips, match and miss effects, reveal ripples, confetti, counting-up score) that respect the reduced-motion setting.
- Light and dark themes; responsive layout for phones.

### Infrastructure
- GitHub Actions: CI (typecheck, unit tests, build), live deploys to Firebase Hosting from `master`, and 7-day preview links on pull requests.
- Dependabot for npm packages and GitHub Actions.

[1.0.0]: https://github.com/bcExpt1123/braingame/releases/tag/v1.0.0
