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
| Schulte Table | Attention | Find numbers, letters or an alternating 1-A-2-B sequence in order on a 3×3 to 7×7 grid. Optional reshuffle after every hit and dimming of found cells. Fully playable from the keyboard: arrows move a cursor, Enter / Space picks; N / P / Esc / X / S for new game, pause, stop and settings. **Local versus**: two players race on the same board on one computer (W A S D + Space vs arrows + Enter; two keyboards work too). **Online**: race 2 or more friends over WebRTC, peer to peer, with live standings; join with a 4-digit room code. | 20 per cell + speed bonus against a 1.2 s per cell par − 15 per wrong tap, × difficulty multiplier |
| Color–Word Clash | Speed | A color word is printed in a different ink; tap the ink color (Stroop test). 12–48 trials, 3–6 colors, 50% or 75% of trials with word and ink differing. Number keys work as answers. | 50 per correct answer + speed bonus against a 1 s average + focus bonus for little extra time on mismatches − 25 per wrong answer, × difficulty multiplier |
| Quick Math | Math | Arithmetic against the clock (30, 60, 90 or 120 s): +, −, ×, ÷, mixed, or missing number (`7 × ? = 42`). Starting level 1–5; problems get harder every 4 correct answers. On-screen keypad or keyboard; a right answer is taken as soon as it is typed. | 10 × level per correct answer + 25 per 5 in a row − 20 per wrong answer, scaled to a minute, × mode multiplier |
| Mental Rotation | Spatial | Two block shapes side by side: is the right one the left one turned, or its mirror image? 12, 20 or 32 trials, 5–8 squares per shape, turns of right angles only or any angle in 30° steps. Half the pairs are mirrored. Arrow keys or 1/2 answer. | 50 per correct answer + speed bonus against a 2.5 s average − 50 per wrong answer, × difficulty multiplier |
| Anagram Rush | Language | Unscramble words against the clock (60, 90, 120 or 180 s). Start at 4, 5 or 6 letters; words get one letter longer every 3 solved, up to 8. Any list word with the same letters counts. Tap tiles or type; Space reshuffles, 1 gives a hint (reveals the next letter), 2 skips. | Points by word length (4 letters 40 … 8 letters 180) − 10 per hint, scaled to a minute |
| N-Back | Memory | Press Match when the item is the same as the one N steps back. Squares on a 3×3 grid or letters; blocks of 20 + N items with 6 matches. Start at 1- to 6-back, 2–8 blocks, slow/normal/fast pace (3, 2.5 or 2 s per item). Adaptive mode moves N up after a block with ≤ 2 errors and down after ≥ 6. Space, M or J press Match. | 20 × N per match caught − 20 × N per false alarm, × pace multiplier |
| Sequence Recall | Memory | Watch squares light up on a 3×3 or 4×4 grid, or digits flash by, then repeat them forward or backward. Start at 2–5 items; each success adds one, up to 15. 1–3 lives (a mistake gives a new sequence of the same length); slow/normal/fast playback. Tap-first for phones; digits also work from the keyboard. | 10 per item of every recalled sequence + head start for skipped lengths, × difficulty multiplier |
| Go / No-Go | Speed | Tap fast when the target appears, hold back for everything else. Colors (green circle vs red) or shapes (star vs other shapes, same color). 20, 40 or 60 trials, 70% or 80% targets, 1 / 0.8 / 0.6 s to tap, random gaps between items. Tap the board, Space or J. | 30 per hit + speed bonus against a 500 ms median + 50 per hold − 50 per false alarm − 10 per miss, × difficulty multiplier |
| Flip Grid | Logic | Each tap flips a tile and its neighbours; turn every tile dark. Boards 3×3 to 7×7, plus pattern (4 neighbours) or square pattern (all 8), easy/medium/hard. Every board is solvable, and the fewest possible moves is shown. Hint (a tile from a shortest solution) and Reset board; arrow keys move between tiles. | 20 per tile for solving + up to 30 per tile scaled by fewest ÷ your moves − 5 per tile per hint, × difficulty multiplier |
| Odd One Out | Attention | Find the one tile that is slightly different: a lighter or darker shade, turned a little, or a bit bigger or smaller (or mixed). 10, 15 or 20 rounds on a 4×4, 5×5 or 6×6 grid; the difference shrinks every round (e.g. 40° down to 6°). | 30 + 10 per round in for each find + speed bonus against a 120 ms-per-tile median − 20 per wrong tap, × difficulty multiplier |
| Number Sequences | Logic | Find the next number in a pattern: same step, multiply, two sequences woven together (basic), plus growing steps, sum of the two before, squares and alternating operations (all patterns). 10, 15 or 20 puzzles; numbers grow from level 1 to 4. Keypad or keyboard; a right answer is taken as soon as it is typed, and the rule is shown after every answer. | 40 + 10 × level per right answer + speed bonus against an 8 s median − 25 per wrong answer, × 1.2 for all patterns |
| Flash Grid | Memory | Some tiles light up together for a moment, then go dark; tap the same tiles in any order. One tap per lit tile. A perfect board adds a tile and a mistake takes one away (3 to 19 tiles); the grid grows from the starting size up to 7×7 so no more than 40% of it is lit. Start at 3–6 tiles on a 4×4 to 7×7 grid, 8/10/12/15 boards, long/normal/short show (1.8 / 1.2 / 0.8 s). Missed tiles are shown after each board; arrow keys and Enter work too. | 5 × pattern size per right tile − 20 per wrong tile, × difficulty multiplier |
| Flock Arrows | Attention | Five arrows in a row: answer the way the middle one points and ignore the others (flanker task). 20, 40 or 60 trials; 30%, 50% or 70% of trials have the outer arrows pointing another way; left/right or all four directions; arrows still or drifting across the screen. 2.5 s to answer, random gaps between trials. Arrow keys or the on-screen buttons. The summary shows how much slower you are when the arrows disagree. | 30 per right answer + speed bonus against a 650 ms median − 30 per wrong answer − 15 per timeout, × difficulty multiplier |
| Falling Sums | Math | Problems fall in drops; type the answer to clear one before it lands. Several fall at once; the lowest is highlighted, and an answer clears the lowest drop it matches. Every 4 drops cleared the level goes up: drops fall faster, come more often and the numbers grow. + only, + −, × ÷ or all four; slow/normal/fast start (12 / 9 / 7 s to fall); 1, 3 or 5 lives. Keypad or keyboard; a right answer is taken as soon as it is typed. | 10 × level per drop + up to the same again for clearing it high up − 10 per answer that matches no drop, × difficulty multiplier |
| Same as Last? | Speed | Symbols appear one at a time; answer as fast as you can whether each is the same as the one just before. Timed round (45, 60 or 90 s), 3, 4 or 6 symbols (each its own shape and color), 33%, 50% or 67% repeats (never more than 4 of one kind in a row). ← or the No button for different, → or Yes for the same. | 10 per right answer × a streak multiplier (×1 to ×5, up one every 5 in a row) − 20 per wrong answer, scaled to a minute, × symbol-set multiplier |
| Which Is Bigger | Math | Two expressions side by side (e.g. `7 × 8` vs `9 × 6`); tap the bigger one, or Equal, as fast as you can. Timed round (45, 60 or 90 s); + −, × ÷ or all four; small, medium or large numbers. Pairs are close in value, so you have to work them out. With Equal on, about 1 in 5 pairs are equal, written another way. Tap a side or press ← / →, ↓ or = for Equal. Each answer is shown worked out. | 20 per right answer + 25 per 5 in a row − 20 per wrong answer, scaled to a minute, × difficulty multiplier |
| Two Rules | Attention | A card with a letter and a number lands in the top or bottom half. Top: is the number even? Bottom: is the letter a vowel? (task switching). 24 or 48 cards, or as many as you can in 60 or 90 s; 25%, 50% or 75% of cards switch halves (exactly that share, in random order, never more than 8 switches or repeats in a row). 3 s per card. ← / → or the No / Yes buttons. The summary shows the switch cost: how much slower you are just after the rule changes. | 30 per right answer + 20 per 5 in a row + speed bonus against a 1 s median (card rounds) − 30 per wrong answer − 15 per timeout, scaled to a minute on timed rounds, × switch-rate multiplier |
| Hidden Rule | Logic | Sort each card under one of four key cards (1 red triangle, 2 green stars, 3 amber crosses, 4 blue circles). You are only told right or wrong: work out whether the rule is color, shape or count (card sorting). After about 5, 8 or 10 right in a row (give or take one, so you can't count it) the rule changes without warning. 32, 48 or 64 cards; color and shape only, or color, shape and count. Every card points to a different key under each rule. Tap a key card or press 1–4. The rules and when they changed are shown at the end, with how often you kept to the old rule. | 20 per right sort + 40 per rule worked out − 30 per sort by the old rule once a "wrong" has shown it changed − 10 per other wrong sort, × difficulty multiplier |
| Ball Tracker | Attention | Some identical balls light up for 2 s, then all of them move around, bouncing off the walls and each other (multiple object tracking). When they stop, tap the ones that lit up. 8 rounds; 6–14 balls, 2–6 targets (always at least 2 non-targets), slow/normal/fast, moving for 5, 8 or 12 s. Adaptive targets: one more after a perfect round, one fewer after missing two or more. Balls move with the game clock, so Pause freezes them. | 5 × targets per target found + 10 × targets per perfect round, × difficulty multiplier |
| Meaning vs Ink | Attention | Two words: a color word on the left in plain ink, and a color word on the right printed in a color. Does the left word's meaning match the right word's ink? Answer yes or no as fast as you can (response inhibition). Timed round (45, 60 or 90 s); 3–6 colors; 25%, 50% or 75% conflict cards, where the right word names a different color than its ink (on some "no" cards it names the left word itself). Half the cards match, never more than 4 alike in a row. ← or the No button, → or Yes. The summary shows the conflict cost: how much slower you are on conflict cards. | 10 per right answer × a streak multiplier (×1 to ×5, up one every 5 in a row) − 20 per wrong answer, scaled to a minute, × colors and conflict multipliers |
| Match Back | Memory | Picture cards are dealt one at a time; is each one the same as the card two before it? (a timed 2-back run). The first two cards are shown on their own. Timed round (45, 60 or 90 s); 4, 6 or 8 different cards (each its own shape and color). About 40% of cards match two back (never more than 4 alike in a row), and about 30% of the rest repeat the card just before, to catch holding only one card. ← or the No button, → or Yes. The summary shows matches caught and repeats of the last card called a match. | 10 per right answer × a streak multiplier (×1 to ×5, up one every 5 in a row) − 20 per wrong answer, scaled to a minute, × card-set multiplier |
| Letter Grab | Language | A 4×4 or 5×5 grid of letters; spell as many words as you can by dragging through neighboring letters (diagonals too, each letter once per word) before time runs out (60, 90, 120 or 180 s). Shortest word 4 or 5 letters. Every grid is built to hold plenty of words from the Anagram Rush list (at least 20 on 4×4 and 40 on 5×5 with 4+ letters). Drag, tap letters one by one and tap the last again, or type a word and press Enter. Finding every word ends the round early, and the words you missed are shown at the end. | Points by word length (4 letters 40 … 8 letters 180) + 5 per percent of the grid's words found, × time, grid and shortest-word multiplier |
| Stepping Stones | Memory | Stones are scattered across a pond; a hopper jumps from stone to stone, then stops. Retrace its path by tapping the stones in the same order, or in reverse. The stones are placed again before every path (never overlapping), so fixed positions don't help. A retraced path makes the next one a hop longer, a wrong tap ends the path and makes the next one a hop shorter (2–12 hops). From 5 hops the hopper sometimes comes back to a stone it already landed on. Start at 2–6 hops; 6–16 stones; 8, 12, 16 or 20 paths; slow/normal/fast hops. Taps are ignored while the hopper is jumping, and Pause freezes it mid-hop. | 5 × path length per hop of every retraced path + 5 per right tap before a slip, × order, speed and stones multiplier |
| Fish Feeding | Memory | Identical fish swim around a pond in lazy curves, crossing over and under each other. Tap each fish once to feed it; fed fish look just like hungry ones, so you have to keep track of who has eaten. Feeding a fish twice is a double feed. When every fish has eaten, the next round starts with a new pond. Start with 3–8 fish; slow/normal/fast; 5, 8, 10 or 12 rounds. Adaptive (default): a clean round adds a fish, 2+ double feeds take one away; off: every round adds a fish. Past 12 fish the fish swim 10% faster per step instead. Pause freezes the pond. | 5 × fish in the round per fish fed − 20 per double feed, × speed multiplier |
| Shape Sequences | Logic | A row of four tiles changes by a rule in size (grows, shrinks or alternates), color (repeats 2 or 3 colors), rotation (45° or 90° steps either way, on shapes that show every turn) or count (one more, one fewer, or alternating). Pick the next tile from four choices; each wrong choice gets one feature wrong. 1, 2 or 3 rules at once; 10, 15 or 20 puzzles; no time limit, 20 s or 10 s per puzzle. Tap a choice or press 1–4. After every answer you see the rules. | 40 + 20 per rule per right answer + speed bonus (up to 30, falling to 0 at par) − 20 per miss or timeout, × time-limit multiplier |
| Reaction Lights | Speed | A light comes on after a random wait (1–4 s, unpredictable). Simple: press Space or J (or tap) the moment it lights. Choice: 2, 3 or 4 lights; press the key under the one that lights (F J · F J K · D F J K, or 1–4, or tap it). Pressing before the light, or under 100 ms after it, is a false start and the trial is replayed. 10, 20 or 40 trials. Pausing restarts the trial in progress. Shows median, best and spread in ms and a chart of every trial. | 30 per right press + speed bonus (median vs par 300 ms, or 400 / 450 / 500 ms with 2 / 3 / 4 lights; −50% to +100%) − 20 per false start − 30 per wrong light − 10 per miss, × 1.1 / 1.2 / 1.3 for 2 / 3 / 4 lights |
| Target Tap | Speed | Round targets pop up at random spots and shrink away; tap or click each before it's gone. Every 4 hits in a row raise the level (smaller, shorter-lived, quicker targets that appear farther from the last); letting one shrink away lowers it. Large, medium or small targets; 30 or 60 s; optional red ✕ decoys you must not hit. Mouse, touch and pen (touch gets a little extra hit area). Pause hides and freezes the board. Logs distance and width of every hit (Fitts' law). | 20 per hit + up to 10 for hitting dead center + 30 per level above 1 at the peak − 30 per decoy − 5 per empty tap − 5 per target let go, × 1.15 medium / 1.3 small, × 1.1 with decoys |

Every game page has Start / Pause / Resume / Stop. Pause blurs the board, and hiding the tab pauses automatically. Each page also shows a live session log, the best scores, and a "How scoring works" panel.

## Structure

```
src/core/            shared, game-agnostic
  games/             GameDefinition type, registry, categories, search
  session/           useGameSession (status machine + stopwatch + logging)
  logging/           localStorage log store (braingame:logs:v1), hooks, event formatting
  scoring/           ScoreBreakdown type, buildScore, bestScores
  multiplayer/       reusable multiplayer: WebRTC rooms (4-digit room codes, or copy-and-paste codes), lobby UI, per-player keys, race ranking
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

### Adding multiplayer to a game

Set `multiplayer: { local, online, preload }` in `defineGame`. The page then shows a Solo / Local versus / Online picker. Each mode is a component that receives `MultiplayerProps` (`settings`, `onBusyChange`); multiplayer rounds are not scored or logged. Everything it needs is in `src/core/multiplayer` (see `index.ts`, and Schulte's `LocalVersus.tsx` / `OnlineRace.tsx` for a full example):

- **Online**: `useRoom(gameId)` + `<RoomLobby mp={mp} onStart={…} />`. The host calls `mp.room.startRound(config)` (put a seed in `config` and deal with `seededRng(seed)`, so every player gets the same board); `mp.state.round` then holds the config and a local `startAt` after the countdown. Send with `mp.room.send(type, data)` and listen with `useRoomMessages`. `RaceStandings` / `rankRace` cover race-style results.
- **Local**: `usePlayerKeys(TWO_PLAYER_KEYMAPS, enabled, (player, action) => …)`.

Players connect peer to peer. To find each other, the host gets a **4-digit room code** from the free public [PeerJS](https://peerjs.com/) server (`0.peerjs.com`), which only introduces the players; the game traffic never goes through it. The server is run by a third party, so when it can't be reached the lobby offers **copy-and-paste codes** instead, which need no server at all: the host sends an invite code to each guest, and the guest sends a reply code back. The CSP in `firebase.json` allows `0.peerjs.com`, and PeerJS is in its own chunk, loaded only when a room is hosted or joined. Only public STUN servers are used, so a few strict networks can't connect.

The shell remounts the game component for every new board, so a game only manages the state of one round. Categories live in `src/core/games/categories.ts`; tags are free-form lowercase strings.

## CI/CD and deployment (Firebase Hosting)

Firebase project: `trainbrain-game`. Live site: https://trainbrain-game.web.app

| Workflow | Trigger | What it does |
|---|---|---|
| [ci.yml](.github/workflows/ci.yml) | push to any branch except `master` | install (frozen lockfile), typecheck, unit tests, build |
| [deploy.yml](.github/workflows/deploy.yml) | push to `master`, manual | runs CI, then deploys `dist/` to the **live** channel |
| [preview.yml](.github/workflows/preview.yml) | pull request | runs CI, then deploys a **preview channel** (expires in 7 days) and comments its URL on the PR |

Hosting config is in [firebase.json](firebase.json): long-term caching for hashed `/assets/**`, `no-cache` for HTML, and security headers including a strict Content-Security-Policy (`'self'` only, no inline scripts or styles; keep it that way or update the policy). GitHub Actions are pinned to commit SHAs, and Dependabot opens monthly update PRs for npm packages and Actions (it updates the pins too).

### One-time setup: deploy credentials

The deploy jobs need a service account key in the repo secret `FIREBASE_SERVICE_ACCOUNT`. Until it exists, they skip with a warning.

1. Firebase console → Project settings → **Service accounts** → **Generate new private key** (downloads a JSON file).
2. `gh secret set FIREBASE_SERVICE_ACCOUNT -R bcExpt1123/braingame < path/to/key.json`
3. Delete the downloaded JSON file.

Alternatively, `pnpm dlx firebase-tools init hosting:github` creates the service account and secret for you, but it uses a different secret name.

Manual deploy from your machine: `pnpm dlx firebase-tools login`, then `pnpm firebase:deploy`.
