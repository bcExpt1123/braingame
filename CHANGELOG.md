# Changelog

All notable changes to this project are documented here. The format follows [Keep a Changelog](https://keepachangelog.com/en/1.1.0/), and versions follow [Semantic Versioning](https://semver.org/).

## [1.33.0] - 2026-12-23

### Added
- **Text Hunter** (Speed): you get a question or a target, like a name, a date or a number, and then a full page of text. Tap the word or phrase that answers it as fast as you can. Trains scanning and skimming.
  - 15 passages of our own (notices, short articles, a letter and stories; 5 each of about 60, 120 and 220 words) in a content file in the game folder, with 3 to 6 fact questions each. Every answer appears exactly once in its passage, and tapping any word of it counts.
  - Target types: exact word (a word of 5+ letters that appears only once in the passage and isn’t a common word), fact, or mixed (the two take turns). Passages come round again when there are more rounds than passages, never with the same target twice.
  - Each round shows the target first; Enter, Space or the button shows the page and starts the clock. A bar shows the time used, with a mark at par. A wrong tap strikes the word out (tapping it again doesn’t count twice). After a find, or when time runs out, the answer is marked for a moment.
  - Settings: target type, passage length, 5 / 10 / 15 rounds, 10 / 20 / 30 s per round or no limit. The page blurs while paused.
  - Scored at 50 per find + a speed bonus of up to 50 (25 at par, 0 at twice par) − 15 per wrong tap. Par is 1 s + 20 ms per word of the passage, × 1.5 for a fact question.
  - Win animation at the end: the card glows and light runs down the list of rounds.
- **Phrase Flash** (Speed): a phrase flashes for a moment and is covered by a mask. Pick the phrase you saw from four similar ones, or type it. Phrases get longer and the flash gets shorter as you improve. Trains taking in several words at a glance.
  - 128 phrases of our own from 1 to 8 words, in a content file in the game folder. A phrase is not repeated in a game while fresh ones of its length are left.
  - Wrong choices are made from the phrase: one word swapped for a real lookalike word (from a list of lookalike groups such as kite / bite / site), a few letters changed (two inner letters swapped, or a vowel changed, in words of 4 letters or more), or two neighboring words swapped. Real lookalike words come first, and each choice changes a different word where it can.
  - Each trial: a + for 0.6 s, the phrase for the flash time (ended in the frame nearest its time; the real time on screen is logged), then a mask of symbols. A pause before the answer replays the trial with a new phrase.
  - Answer mode pick (1–4 or tap) or type (case and punctuation don’t matter); starting length 1–6 words; flash time adaptive or fixed at 100, 200, 300, 500, 750 or 1000 ms; 20, 30 or 40 trials. Two right in a row add a word (up to 8), a wrong answer takes one away. Adaptive flash starts at 500 ms and gets 15% shorter after a right answer and 20% longer after a wrong one, between 50 and 1000 ms.
  - Scored at 10 × √(500 ÷ flash ms) per word read right (7 at 1000 ms, 10 at 500 ms, 16 at 200 ms, 22 at 100 ms). Picking scores the whole phrase or nothing; typing scores each word typed right and in order. × 1.25 for typing.
  - Win animation at the end: the stage glows and bars for every phrase (height = words, green = right) grow in and light up in turn.
- **Reading Pacer** (Language): a whole passage is on the page and a guide moves through it line by line at a set speed. Keep up with it, then answer questions. The speed adapts to your answers. Trains steady reading with fewer backward glances.
  - 12 passages of our own (4 each about 100, 180 and 280 words long), with 3 multiple-choice questions each. A game is 3 passages of the chosen length; the passage is hidden while you answer.
  - The passage is laid out in lines that fit the board, measured in the page font. Every word gets time in proportion to its length plus one, so the whole passage takes exactly words × 60 000 ÷ wpm ms. The pacer follows the pausable clock frame by frame and starts after a short lead with the first word marked.
  - Guides: highlight (a soft band on the current line, read words tinted and the current word strongest), fade read lines (everything passed fades out) or free (no guide: read at your own pace and press Done; this measures your normal reading speed).
  - Starting speed 150, 200, 250, 300 or 400 wpm. Adaptive speed on or off: all three right → one step faster, one wrong → same, more wrong → one step slower, in steps from 100 to 700 wpm.
  - Scored as average words per minute × share of questions right; free reading counts up to 700 wpm.
  - Win animation at the end: the card glows, light runs down the passages and their speed bars fill in.
- **Lane Dodger** (Speed): run along a track that keeps getting faster and switch lanes to dodge what comes at you. Trains reaction speed.
  - 3, 4 or 5 lanes; 60, 90, 120 or 180 s; slow, medium or fast start. The speed grows evenly to twice the starting speed.
  - Every row leaves at least one lane open, and from any open lane the next row has an open lane at most one switch away. About two rows in three are aimed at the lane you are in, so standing still doesn't work.
  - ← → or A / D, two buttons, or a tap to the left or right of the runner. Each press moves one lane.
  - A hit makes you stumble for 1 s: no distance counts, and nothing else can hit you. Stepping sideways into an obstacle is a hit too.
  - Near miss: leaving a blocked lane with 350 ms or less to spare and getting past that row untouched. You must have been in the lane for 300 ms, so hopping in and out doesn't count.
  - The track moves in fixed time steps on the pausable clock, so it plays the same at any frame rate and freezes while paused. With reduced motion on, it moves at a slow, steady speed and the lane marks stand still.
  - Scored at 1 per meter + 10 per near miss − 30 per hit, × 1.1 for 4 lanes and × 1.2 for 5.
  - Win animation at the end: the stage glows and light runs across the lanes.
- **Same Place?** (Speed): shapes flash on a grid. Is each one in the same spot as the one just before, whatever its shape? Trains spatial processing speed.
  - Each shape flashes for 0.6 s; you can answer while it shows or after it is gone. The first one stays up a little longer because there is nothing to compare it with.
  - 2×2, 3×3 or 4×4 grid; 45, 60 or 90 s. The spot repeats about half the time, never more than 4 of one kind in a row.
  - Distractor shapes (on by default): the shape and color stay the same half the time, independently of the spot, so they say nothing about the answer. Off: always the same circle.
  - ← or No for a different spot, → or Yes for the same one.
  - With distractors on, the summary compares your median time when the shape misled (same shape elsewhere, or a new shape in the same spot) and when it didn't.
  - Scored like Same as Last?: 10 per right answer × a streak multiplier (×1 to ×5) − 20 per wrong answer, scaled to 60 s. × 0.9 for 2×2, × 1.1 for 4×4, × 1.2 with distractors.
  - Win animation at the end: the stage glows and light crosses the grid from corner to corner.
- **Sound Alike** (Speed): hear one syllable from a pair that sounds nearly the same, like "ba" and "da", and pick the one you heard. Trains fine listening.
  - Easy pairs start with quite different sounds (ba/la, da/sa, ma/ka), medium pairs differ only in voicing (ba/pa, da/ta, ga/ka), and hard pairs only in where the sound is made (ba/da, pa/ta, ma/na, fa/sa). Play one level or all mixed.
  - 20, 30 or 40 trials; slow, normal or fast speech. Trials come in shuffled blocks with each syllable of each pair once, so neither button is a better guess.
  - Tap a syllable, or press ← / → or 1 / 2. After a mistake the right syllable is shown and spoken again. Pausing before you answer plays the trial again.
  - Spoken with the browser's speech voice (the same voice pick as Listen Back). If there is none, the board and the log say so and the game waits.
  - The summary shows right answers for each pair, the median answer time and your hardest pair.
  - Scored at 10 per right answer × 1 / 1.5 / 2 for an easy / medium / hard pair, × 0.9 for slow and × 1.2 for fast speech.
  - Win animation at the end: the stage glows, sound waves ripple into the ear and light runs along the pairs.
- **Feeling Match** (Memory): a face shows a feeling for a moment. Pick the face with the same expression from a set of different people. Trains reading emotions.
  - Faces are drawn from simple shapes: the expression comes only from the brows, eyes and mouth (and a wrinkled nose for disgust). Head shape, skin, hair and nose come from Face Recall and never depend on the feeling.
  - Every person in a round is different, and every choice shows a different expression, so only the feeling can be matched.
  - Expression sets: basic (happy, sad, angry, surprised), wide (+ scared, disgusted) and subtle (+ calm, smug, sleepy, worried). When the set has an expression that is easy to mix up with the right one, it is always among the choices.
  - 3, 4 or 6 choices (up to 4 with the basic set); the face shows for 0.5, 1 or 2 s; 20 rounds.
  - Tap a face or press its number. After each pick every face is labeled with its feeling. The summary shows results for each feeling and your most common mix-up.
  - Scored at 50 per right match + a speed bonus of up to 25 that falls to 0 at 4 s. × 1 / 1.2 / 1.5 for the set, × 1 / 1.1 / 1.3 for 3 / 4 / 6 choices, × 1 / 1.1 / 1.2 for 2 / 1 / 0.5 s.
  - Win animation at the end: the stage glows and light runs across the faces.
- **Pantry Count** (Memory): items drop into a closed pantry box and others are taken out, one at a time. At the end, say how many of one item are inside. Trains updating working memory.
  - The box starts empty and never holds more than 9 of one item, so every answer is one key. About 1 move in 3 takes something out (fewer while the box is nearly empty). The question favors an item that was also taken out.
  - Items are a tomato, lemon, egg, can and loaf, drawn from simple shapes. Each move also shows in words ("+ Egg in", "− Can out"), so it reads the same with reduced motion.
  - Settings: 2–5 item types; 6, 10, 14 or 20 moves; slow, normal or fast; 6, 10 or 15 rounds.
  - Answer with the 0–9 keypad or the number keys. The box then opens to show its contents. Pausing during the moves deals a new round, so a pause can't be used to rehearse.
  - The summary shows right answers, median answer time and near misses (one off). Every round is logged with its moves.
  - Scored at 10 × moves + 25 × item types per right count, × 0.8 slow, × 1.3 fast.
  - Win animation at the end: the stage glows and light runs along the strip of results.
- **Ripple Sweeps** (Speed): two canvas ring patterns flash in a row, each moving outward or inward; pick the pattern (out-out, out-in, in-out, in-in). Patterns shorten after right answers and lengthen after misses. Settings for starting duration, pattern contrast and trials; more points at shorter durations. With reduced motion, the tutorial shows a still preview with arrows.
- **Sound Pairs** (Memory): a memory-matching grid where every card hides a sound instead of a picture: short tone patterns or simple syllables, all synthesized with Web Audio. Grids from 2×3 to 5×6; points per pair plus an efficiency bonus against par flips.
- **Pitch Sweeps** (Speed): hear two quick tone sweeps (synthesized with Web Audio), each rising or falling, and pick the pattern: up-up, up-down, down-up or down-down. Sweeps shorten after right answers and lengthen after misses. Settings for starting sweep length, frequency range and trials; more points at shorter sweeps; reports the final sweep length in ms.
- **Tone Hunt** (Memory): hear a target tone, then tap every time it plays in a sequence of look-alike tones. Tones are synthesized with Web Audio; the pitch gap narrows after a perfect trial and widens after mistakes. Settings for sequence length, starting pitch gap and trials; points per hit minus a penalty per false tap; reports the final gap in cents.
- **Quick Spot** (Speed): a busy strip of shapes scrolls past once; then answer whether a given object went by (look-alike "no" probes) or how many of one shape or color went by. Settings for scroll speed, strip length, question type and rounds; points per right answer × a speed multiplier.
- **Name Tags** (Memory): meet 3–10 people one at a time, each with a name tag (and optionally a job), then pick the right name (and job) for each as they come back in a different order. Faces are built from simple shapes (shared with Face Recall). Settings for people per round, study time and details to remember; points per right match, minus a penalty per wrong one.
- **Pack It** (Spatial): pick, from four pieces, the one that fills the gap in a packed suitcase; pieces are shown turned, and optionally flipped. With flips off, the mirror image of the gap is a trap. Settings for piece size (3–6 squares), flips, rounds and time per puzzle; scored per fit with a speed bonus, minus a penalty per wrong pick.
- **Bird Watch** (Speed): a flock of 8–24 birds flashes; one differs in color, facing or wings. Tap where it was. The flash shortens 15% after each right spot and lengthens 25% after a miss; right spots score more at shorter flashes.
- **Hold the Target** (Attention): remember one target image, then press (Space, J or tap) for every image except the target as images appear one at a time at uneven speeds. Settings for trials, how often the target shows and timing variability; scored per correct response, with a larger penalty for pressing on the target.
- **What's New** (Memory): study a scene of objects. It hides for a moment and comes back with one new object. Tap the new one. The scene keeps growing each round. Trains visual memory.
  - Objects sit on a 6 × 5 grid of spots; no two are alike (8 shapes × 6 colors, our own simple shapes). Every object stays where it is, and each round's new object stays too, right or wrong, so the scene grows by one every round.
  - Start with 3, 5 or 7 objects; 10, 15 or 20 rounds. The study view lasts 0.6 s (long), 0.4 s (normal) or 0.25 s (short) per object on screen, at least 1.5 s, then the scene hides for 0.8 s. You have 10 s to pick, shown by a time bar. A missed new object is pointed out. Pausing replays the round from the study view with a different new object.
  - Scored at 10 points per object in the scene for each right pick, the new one included (60 with 6 objects, 200 with 20), × 0.8 / 1 / 1.25 for long / normal / short study. The summary shows the biggest scene in which you found the new object.
  - Win animation at the end: the scene glows, the objects light up in a sweep and light runs along the strip of results.
- **Tower Watch** (Attention): a tower full of windows is shown, then briefly blanked and shown again with one window changed. Tap the changed window. Trains change detection.
  - Windows come in six looks of our own: dark, lit, curtains, blinds, a plant on the sill or a glowing lamp. Exactly one window changes to a different look. The blank in between hides the flicker of the change, so it has to be found from memory of the tower.
  - 12 (3 × 4), 20 (4 × 5) or 30 (5 × 6) windows; blank 200, 500 or 1000 ms; 10, 15 or 20 rounds; 5, 10 or 15 s to find it, shown by a time bar. The first view stays up 1.5 s + 60 ms per window.
  - A wrong window is marked red and you keep looking; it counts once. A missed change is shown with what it changed from and to. Arrow keys move between windows and Enter or Space taps. Pausing replays the round from the first view with a new tower; wrong taps already made still count.
  - Scored at 50 per change found + a speed bonus of up to 50, falling evenly to 0 at the time limit, − 20 per wrong window, × 0.8 / 1 / 1.25 for 12 / 20 / 30 windows and × 1 / 1.1 / 1.2 for a 200 / 500 / 1000 ms blank.
  - Win animation at the end: the windows light up floor by floor and light sweeps along the strip of results.
- **Word Scale** (Language): arrange a few words in order of intensity, e.g. cold → mild → hot → boiling. Trains semantic precision.
  - 36 scales of our own, five words each, picked with clear steps so the order isn't a matter of taste: temperature, size, speed, light, loudness, mood, anger, hunger, wetness, wind, rain, chance, how often, amount, quality, difficulty, price and more, plus concrete ones like puddle → pond → lake → sea → ocean.
  - Each puzzle takes 3, 4 or 5 words from a scale, in scale order, and offers them jumbled (never already in order), with the topic and both ends shown: "Order by temperature: coldest → hottest". Tap the words from least to most, or press 1–5; tap a placed word or press Backspace to take it back. Placing the last word checks the order. After a miss the right order is shown.
  - 8, 12 or 16 puzzles, no scale twice; no time limit, 30 s or 15 s per puzzle. When time runs out, the words placed so far are checked.
  - Scored at 10 per word in its right place (partial credit) + 30 per scale put fully in order, × 1.1 for a 30 s limit and × 1.25 for 15 s.
  - Win animation at the end: the card glows, the slots light up in order and light sweeps along the strip of results.
- **Synonym Pick** (Language): a target word and several options, some of them look-alikes or related words. Pick the true synonym. Trains vocabulary.
  - 64 words of our own, each with its synonym and four traps: the opposite, a look-alike or sound-alike (rapid → vapid, quiet → quite) and two related words from the same topic (rapid → race, motor). Each question takes the synonym and a random set of the traps.
  - 3, 4 or 5 options; 10, 15 or 20 words per game, no word twice; 6, 10 or 15 s per word, shown by a time bar. Tap an option or press 1–5. After a miss the board says which kind of trap you picked, and the summary counts opposites, look-alikes and related words picked.
  - Scored at 50 per right answer + a speed bonus of up to 50, falling evenly to 0 at the time limit, − 20 per wrong answer, × 0.9 / 1 / 1.15 for 3 / 4 / 5 options. Running out of time scores nothing.
  - Win animation at the end: the card glows and light sweeps along the strip of results.
- **Fill the Blank** (Language): a sentence with a missing word and four choices. Pick the word that fits the context best. Trains reading comprehension.
  - 90 sentences written for the game, 30 per level: easy (everyday things), medium (the rest of the sentence tells you why) and hard (less common words and near-misses that need a careful read). Each has three wrong words of the same kind that are grammatical but don't fit what the sentence means. Mixed takes the levels in turn.
  - 10, 15 or 20 questions, no sentence twice in a game; 8, 12 or 20 s per question, shown by a time bar. Tap a word or press 1–4. The right word is filled into the sentence after each answer, and stays up longer after a miss so you can read it. Pause hides the sentence and freezes the clock.
  - Scored at 50 per right answer + a speed bonus of up to 50, falling evenly to 0 at the time limit, × 0.8 / 1 / 1.3 / 1.1 for easy / medium / hard / mixed. Wrong answers and timeouts score nothing.
  - Win animation at the end: the card glows and light sweeps along the strip of results.
- **Odds On** (Math): two bags of colored marbles, two spinners or two piles of cards. Pick which gives the better chance of a given color. Trains probability intuition.
  - Each choice holds 4–16 items in blue, red, green or yellow. The color to hope for changes every round, and each color also has its own mark (● ▲ ■ ★), so the game works without color vision.
  - The two chances differ by 20 or more (easy), 8–20 (normal) or 2–8 (hard) percentage points, worked out on exact fractions. Half the rounds are traps: the better choice has no more of the color than the other, only out of a smaller total, so counting the color alone fails.
  - Bags of marbles, spinners with equal slices, piles of face-down cards, or mixed (the three take turns). 10, 15 or 20 rounds; 10 s to pick, shown by a time bar. ← or 1 for A, → or 2 for B, or tap. After each pick both choices show their odds, e.g. "3 of 5 = 60%". Pause hides the choices and freezes the clock.
  - Scored at 50 per right pick + a speed bonus of up to 50, falling evenly to 0 at 10 s, × 0.8 / 1 / 1.3 for easy / normal / hard. The summary shows accuracy, traps answered right and the median time.
  - Win animation at the end: both choices glow and light sweeps along the strip of results.
- **Best Deal** (Math): two or three groups of coins or price tags appear. Pick the one worth the most, as fast as you can. Trains quick estimation and comparison.
  - Coins are worth 1, 2, 5, 10, 20, 50 or 100, each its own size and color; price tags run from 0.50 to 9.90 in tenths. Coins, price tags, or mixed (the two take turns).
  - Every group has the same number of items (3–6), so counting gives nothing away. The best group is ahead of the next by 25–80% (easy), 10–25% (normal) or 2–10% (hard), and is never tied. It sits in any position.
  - 2 or 3 groups; 10, 15 or 20 rounds. Time to answer is 2 s + 0.8 s per item on screen (11.6 s for 3 groups of 4), shown by a time bar. Tap a group, or press 1–3, or ← → (and ↓ for the middle of three). Each group's total shows after the pick. Pause hides the groups and freezes the clock.
  - Scored at 50 per right pick + a speed bonus of up to 50, falling evenly to 0 at the time limit, × 0.8 / 1 / 1.3 for easy / normal / hard, × 1.1 for price tags or mixed and × 1.2 for three groups. Wrong picks and timeouts score nothing.
  - Win animation at the end: the groups glow and light sweeps along the strip of results.
- **Fair Split** (Math): dots are scattered on a board with a line through it. Decide quickly which side has more dots, or whether the split is even. Trains numerical estimation.
  - A round board with a straight line through it, tilted up to 35° from upright and up to 12% of the board off center, so the bigger half of the board often holds fewer dots and comparing areas doesn't work. Dots never touch each other or the line.
  - Dots: few (10–20), some (20–40) or many (40–70). How close: easy (the bigger side has 62–72% of the dots), normal (56–62%) or hard (52–56%), always at least one dot more. About 1 board in 5 is an even split. The bigger side is left or right at random.
  - 10, 20 or 30 boards; 3, 5 or 8 s to answer each, shown by a time bar. ← / → for the side with more, ↓ or = for Even, or the three buttons. After each answer the dots turn blue and orange by side and both counts show for a moment. Pause hides the board and freezes the clock.
  - Scored at 50 per right answer + a speed bonus of up to 50, falling evenly to 0 at the time limit, × 0.8 / 1 / 1.3 for an easy / normal / hard split and × 0.9 / 1 / 1.1 for few / some / many dots. Wrong answers and timeouts score nothing. The summary shows accuracy, even boards answered right and the median answer time.
  - Win animation at the end: the board glows, the line turns green and light sweeps along the strip of results.
- **Wide View** (Attention): a symbol flashes in the center while a star flashes near the edge. Say which symbol was in the center and where the star was. The flash gets shorter as you improve. Trains your useful field of view.
  - Keep your eyes on the dot. One of 4 symbols (circle, square, triangle, diamond) flashes in the middle, and a star flashes at one of 8 spots on the outer ring, never the same spot twice in a row.
  - A mask of random strokes follows every flash, so it can't linger as an afterimage. The flash is timed by animation frames from the first frame it is on screen.
  - Pick the symbol (buttons or 1–4), then the spot (tap it or press 1–8, clockwise from the top). Afterwards the right spot and symbol are shown.
  - Settings: adaptive or fixed flash time; start (or fixed) at 400, 250, 150 or 80 ms; distractors on or off; 20, 30 or 40 trials. Adaptive: 15% shorter after a fully right trial, 25% longer after a miss, from 20 to 800 ms.
  - Distractors: 23 triangles flash on three rings around the star.
  - The summary reports the final flash time, the shortest one with both answers right, where the staircase settled (median of the last 10 trials) and each answer's accuracy.
  - Scored at 10 + 4000 ÷ flash ms per trial with both answers right, × 1.3 with distractors.
  - Win animation at the end: the field glows and light runs along the strip of results.
- **Beat Keeper** (Attention): a short rhythm plays on a few pads. Play it back with the same timing. Rhythms get longer and trickier. Trains timing and auditory attention.
  - Each rhythm starts with a two-beat count-in. Every note lights its pad and plays its tone, scheduled on the Web Audio clock for tight timing. The lights show every note, so it works with sound off.
  - Rhythms sit on an eighth-note grid. Short ones use quarter and eighth gaps, and longer ones add dotted quarters. The same pad never sounds three times in a row, and from 4 notes on every pad is used.
  - Tap the pads or press 1–4. Timing is counted from your first tap, so only the rhythm matters. A note is hit when the right pad comes within the timing window.
  - A perfect playback adds a note, hitting fewer than half takes one away (3 to 12 notes). After each turn a timeline shows the due notes against your taps.
  - Settings: 2, 3 or 4 pads; first rhythm of 3–6 notes; 80, 100 or 120 bpm; loose, normal or tight timing (±160, 110 or 70 ms). 10 rhythms.
  - Pausing plays the rhythm again on resume.
  - Scored at 10 per hit + up to 10 more for timing (full at 0 ms), × 0.8 loose and × 1.3 tight.
  - Win animation at the end: the stage glows, the pads light up and light runs along the results.
- **Collision Course** (Attention): walkers cross the board on paths that meet. Tap a walker to stop it for a moment so no two collide. More walkers join over time. Trains divided attention.
  - Each walker shows its path and exit. A new walker enters on a path that crosses one already on the board, away from other walkers.
  - Paths that would meet head-on or follow close behind another are never dealt, because a stop can't fix those.
  - A tap stops a walker for 1.5 s, with a ring that runs down. Tap again to keep it stopped. Two walkers that touch both leave the board.
  - One more walker joins every 20 s, up to 4 more than at the start.
  - Settings: 2, 3, 4 or 5 starting walkers; slow, normal or fast (10, 7.5 or 5.5 s to cross the board); 60, 90, 120 or 180 s.
  - The walkers move in fixed time steps on the pausable clock, so the game plays the same at any frame rate and freezes while paused.
  - Scored at 10 per walker that reaches its exit − 25 per collision, × 0.8 slow, × 1.3 fast.
  - Win animation at the end: the board glows and its grid lights up.
- **Unique Picks** (Memory): a tray of items. Each turn, tap one you haven't picked before; then the tray reshuffles and sometimes gains a new item. Picking a repeat ends the round. Trains self-ordered working memory.
  - 24 items: 12 simple shapes (circle, star, moon, bolt, …), each in two colors that are far apart.
  - Items sit in a grid with some empty cells, and at least one moves after every pick, so the layout never helps. A new item is marked "new" for one turn.
  - With growth on, the tray stops growing once every item has been picked, so a round can be cleared: 7 items from 4 with a new one every 2 picks, up to 15 from 8.
  - Settings: 3, 4, 5, 6 or 8 starting items; a new item every 2 or 3 picks or never; 3, 5 or 8 rounds. No timer.
  - At the end of a round every picked item shows its pick number, and a repeat is marked with when it was first picked.
  - Scored at 5 × the items in the tray for each unique pick + 100 per cleared round.
  - Win animation at the end: the tray glows and light runs along the round results.
- **Rule Swap Tiles** (Attention): match a tile to one of two choices, by shape or by color, depending on a cue that changes from trial to trial. Trains cognitive flexibility.
  - One choice always has the target's shape in another color, and the other its color in another shape, so the rule decides the answer.
  - The cue says MATCH BY SHAPE (purple) or MATCH BY COLOR (green). Answer with ← / → or by tapping.
  - Settings: 24, 40 or 60 trials; rule switches rare (20% of trials), sometimes (35%) or often (50%, never more than 4 alike in a row); cue shown or hidden.
  - Hidden cue: the rule must be worked out from the feedback. It holds for a run of trials (8–12, 5–8 or 3–5) and then changes.
  - Switch cost: the summary and live stats compare the median time on switch trials with repeat trials (right answers only), and count errors on each. The strip of results shows switch trials taller.
  - Scored at 20 per right match + a speed bonus of up to 10 (full at 0.6 s, none at 2 s) − 15 per error, × 1.25 with the cue hidden.
  - Win animation at the end: the stage glows and light runs along the strip of results.
- **Point or Drift** (Attention): leaves float across the screen. When they are orange, answer the way they point; when they are green, the way they move. Trains task switching.
  - 7 leaves drift together and wrap around the field. In 3 trials out of 4 they point one way and move another.
  - A chip above the field also names the task ("Where they point", "Where they move"), so color isn't the only cue.
  - Answer with the arrow keys, W A S D or the on-screen pad, within 3 s. Feedback shows the right direction after a mistake.
  - Settings: 24, 40 or 60 trials; the color switches in 20%, 35% or 50% of trials; slow, medium or fast leaves.
  - The summary reports the switch cost (median time on switch trials − repeat trials, from `src/core/trials/` stats) and accuracy when pointing and moving disagree. Switch trials are drawn taller in the strip of results.
  - Scored at 20 per right answer + a speed bonus of up to 10 + 10 more for a right answer right after a switch, × 0.9 slow and × 1.15 fast.
  - Win animation at the end: the field glows and light runs along the strip of results.
- **Word Starts** (Language): you get the first letters of a word, like "PRE". Type as many real words starting with them as you can before time runs out. Trains verbal fluency.
  - Prefixes are the 16 two-letter and 30 three-letter starts with the most words in the Anagram Rush list, so each one has plenty of answers.
  - Answers are checked against a list built by `scripts/build-word-starts-list.mjs` from SCOWL (Debian's American and British lists, lowercase words of 3–10 letters) plus the Anagram Rush words. Rude words are left out. A test fails if the Anagram Rush list changes without a rebuild.
  - Type the rest of the word, or the whole word, and press Enter. Feedback says why a word didn't count (already found, too short, not in the list). None of these cost points.
  - Settings: 60, 90, 120 or 180 s; 2- or 3-letter starts; shortest word 3, 4, 5 or 6 letters (always longer than the start).
  - At the end it shows how many words the list has for that start and a few everyday words you could also have had.
  - Scored at 10 per letter beyond two for each new word.
  - Win animation at the end: the entry glows and light runs over the words found.
- **Root Builder** (Language): combine a word root with prefixes and suffixes (re-, un-, -able, -ment …) to build as many real words as you can. Trains morphology and vocabulary.
  - 43 everyday roots (help, use, care, place, comfort, …). A root is only dealt when it makes at least 4 words with the chosen affixes.
  - Type a word, or tap the chips: a prefix goes in front and a suffix at the end. Spelling changes count: a final e dropped (usable), y to i, a doubled consonant (wrapped), and joined suffixes like -ably and -fully.
  - Words are checked against a list built by `scripts/build-root-builder-list.mjs` from SCOWL. It keeps only words that split exactly into the root plus affixes, along with the affixes used, so "helpline" doesn't count. A few look-alikes that aren't built from the root (career, former) are left out.
  - Affix sets: core (un- re- dis-, -able -ment -ful -less -ness -er), extended (adds pre- mis- over- out-, -ly -ive -ion -al) or all (adds -s -ed -ing).
  - Settings: 3, 5 or 8 roots; 45, 60 or 90 s per root; affix set. Next skips to the next root early.
  - Shows found / possible for each root, and after it some of the words you missed.
  - Scored at 5 per letter + 15 per affix for each new word ("unhelpful" 75).
  - Win animation at the end: the bench glows and light runs over the words found.
- **Recipe Scaler** (Math): a recipe for a number of servings; work out each amount for a new number of servings (halve, double, ×1½, ×¾ …). Trains fractions and proportional reasoning.
  - 12 of our own recipes (pancakes, lentil soup, lemonade, banana bread, …) with 4–5 ingredients each, in cups, spoons, grams, millilitres or whole items.
  - Amounts are picked so every one scales neatly: whole items and whole grams stay whole, cups and spoons land on halves, thirds, quarters or eighths (fractions) or on at most two decimals (decimals). Servings stay whole too. The math uses exact fractions.
  - Type each amount and press Enter (or Check). Any way of writing a number counts: 1 1/2, 1½, 3/2, 1.5 or 1,5. Wrong amounts show the right one, and the factor is revealed after checking.
  - Settings: simple (×2, ×½, ×3), mixed (adds ×1½, ×⅓, ×4, ×¼) or tricky (adds ×¾, ×⅔, ×1¼, ×2½) factors; fractions or decimals; 5, 8 or 12 recipes. No timer, but the summary shows the median time per recipe.
  - Scored at 10 per right amount − 5 per wrong or empty one, × 1.2 for mixed and × 1.5 for tricky factors.
  - Win animation at the end: the card glows and light runs along the results.
- **Odd Feature** (Attention): a field of shapes where every object has an identical twin except one. Find the odd one out. Trains conjunction search.
  - Objects vary in shape (circle, square, triangle, diamond), color, pattern (solid, striped, dotted, outline) and size; the settings pick how many features vary.
  - Every feature value of the odd object also appears on a twin, so no single feature pops out: only the combination does.
  - A wrong tap shakes the object and marks it and its twin. When time runs out the odd one is shown.
  - Settings: 7, 11, 15, 19 or 23 objects; 2, 3 or 4 features; 8, 12 or 16 boards; 10, 20 or 30 s per board.
  - Scored at 20 per find plus a speed bonus of up to 20 that runs out with the board time, − 10 per wrong tap, × (objects / 11) × (features / 3).
  - Win animation at the end: the field glows and light runs along the results.
- **Card Rules** (Attention): cards appear one by one; press only when a card fits the current rule ("red cards", "circles") and hold back otherwise. The rule changes every few cards. Trains selective attention and quick rule updating.
  - Each card is one shape (circle, square, triangle, star) in one of four colors and three fills (solid, outline, striped), all simple SVG.
  - A new rule gets a short pause and a highlighted rule box before its first card. The next rule is never the same as the last, and usually moves to another feature.
  - About 40% of cards fit the rule. Half of the others in a new block fit the previous rule, and pressing one is counted as an old-rule press in the summary.
  - Tap the card, or press Space or J. Presses in the gap between cards count for nothing.
  - Settings: 30, 45 or 60 cards; rule changes often, sometimes or rarely; rules about color, color + shape, or color, shape + fill; slow, normal or fast cards.
  - Scored at 20 per right press + 10 per right hold − 20 per false press − 10 per miss, × a difficulty multiplier from the settings.
  - Win animation at the end: the stage glows and light runs along the strip of results.
- **Center & Edge** (Speed): a vehicle flashes in the middle while a sign flashes near the edge; say which vehicle it was and where the sign was. Trains the useful field of view.
  - The center is one of two very similar vehicles, a sedan and a hatchback: same body, wheels and nose, only the back differs. The sign is a yellow diamond at one of eight spots (corners and edge middles). A mask of short strokes follows each flash.
  - The flash time is adaptive: a two-down, one-up staircase over 13 steps from 500 to 32 ms, so it settles near 71% fully right.
  - With distractors on, grey signs join once the flash reaches 200 ms, two more at each shorter step (up to 12).
  - Click or use the keys: 1 / ← for the sedan, 2 / → for the hatchback, then 1–8 for the sign spot.
  - Settings: starting flash time 400, 250, 160 or 100 ms; distractors on or off; 20, 30 or 40 trials.
  - Scored at 10 + 3000 ÷ flash ms per fully right trial, × 1.25 with distractors. The summary reports the final flash time and the threshold (median of the last turning points).
  - Win animation at the end: the field glows and light runs along the results, drawn as bars that grow as the flash gets shorter.
- **Sound & Sight** (Attention): hear a cue ("color" or "shape"), see a card, and pick the tile that matches the card on the dimension you heard. The printed word on the card sometimes names the other one. Trains audiovisual attention.
  - The cue is spoken with the browser's speech voice; a card with a shape in one of four colors and the word COLOR or SHAPE follows. Without a voice, the cue is shown as text with a short note.
  - Four answer tiles: one matches on the heard dimension, one on the other dimension (a lure, counted in the summary), and two on neither.
  - Click the tile or press 1–4; R says the cue again. After each answer the heard cue is shown and the right tile is marked.
  - Settings: 20, 30 or 40 cards; 0, 25, 50 or 75% of printed words disagree with the cue; 2, 3 or 5 s to answer (on the pausable clock).
  - Scored at 20 per right tile plus a speed bonus of up to 10, − 10 per wrong or slow answer, × a conflict multiplier. The summary splits accuracy into same-word and conflict cards.
  - Win animation at the end: the stage glows and light runs along the results.
- **Edge Flash** (Speed): several cards flash briefly at spots around the edge of the screen; tap the two that held matching cards. Trains peripheral visual speed.
  - 4–8 cards on 12 spots around the edge, each with one of nine simple symbols; exactly two match, and they are never on neighbouring spots. A mask covers every card right after the flash, which is timed with animation frames.
  - Then the cards turn face down, numbered clockwise: tap two (or press 1–8); tapping one again takes it back. The answer shows all faces, with the pair in green.
  - The flash time adapts: 15% shorter after a right pair, 20% longer after a miss, between 40 and 1500 ms.
  - Settings: 4, 5, 6, 7 or 8 cards; starting flash 800, 500, 300 or 150 ms; 15, 20 or 30 trials.
  - Scored at 10 + 3000 ÷ flash ms per right pair, × cards ÷ 6. The summary reports the final flash time and where it settled.
  - Win animation at the end: the field glows and light runs along the results, drawn as bars that grow as the flash gets shorter.
- **Sweep Order** (Memory): a series of ripple patterns plays one after another; then put them in the order you saw them. Trains visual working memory.
  - 12 patterns: rings moving outward or inward, wide or narrow, in blue, green or plum. They use the Ripple Sweeps ring renderer, which now also takes any two colors and spacing (`drawRings`, `drawBlankWith`).
  - After the show, the patterns appear as small moving discs in shuffled order (never already in order). Tap them into the numbered slots (or press 1–8), tap a slot or press Backspace to take one back, and check with Enter. With reduced motion the discs are still, with direction arrows.
  - Feedback marks each slot right or wrong and shows the shown order when something was out of place.
  - Adaptive length: a perfect round adds a pattern, fewer than half right takes one away (2–8). Pausing during the show deals a new sequence that plays on resume.
  - Settings: length 2–8 (the start when adaptive); slow, normal or fast; adaptive or fixed; 6, 10 or 14 rounds.
  - Scored at 5 × the sequence length per pattern in its right place, × 0.85 for slow and × 1.2 for fast.
  - Win animation at the end: the slots glow and light runs along the results.
- **Tap Along** (Memory): a short melody plays with a rhythm; tap it back on one key with the same rhythm. Melodies get longer. Trains rhythm memory.
  - Tones are synthesized with Web Audio (sharing Beat Keeper's `audio.ts`); a "turn your sound on" note shows before starting, and an error shows if the browser has no Web Audio.
  - Melodies walk a pentatonic scale in small steps, with a rhythm on an eighth-note grid that always mixes at least two kinds of gap. Dots fill in as the notes play.
  - Tap the big key, or press Space or J. Each tap plays the next note of the melody, so a right rhythm sounds like the melody again.
  - Judged gap by gap: each gap between taps is compared with the gap between the notes, within the timing window (or 15% of a long gap). One late tap costs one note, not every note after it. A timeline shows due notes against your taps.
  - A melody tapped back in full makes the next one a note longer (up to 12). Pausing replaces the melody with a new one of the same length.
  - Settings: first melody of 3–6 notes; 76, 96 or 116 bpm; loose (±170 ms), normal (±120 ms) or tight (±80 ms) timing.
  - Scored at 10 per note in rhythm + up to 10 more the closer its gap, × 0.8 / 1 / 1.3 for the timing window.
  - Win animation at the end: the key glows and light runs along the results.
- **Syllable Chain** (Memory): hear a series of spoken syllables, then tap them in the same order on cards. Series get longer. Trains auditory working memory.
  - Syllables are spoken with the browser's `speechSynthesis` (reusing `listenback/speech.ts`), each spelled for the voice so it says the syllable rather than the letters. A "turn your sound on" note shows before starting; without a voice the syllables are shown on screen one by one instead.
  - Three sets: open (ba, mo, ki, lu, se, no, ti, fu), all with "a" (only the consonant changes), and sound-alikes (ba, pa, da, ta, ga, ka). A series never repeats a syllable back to back.
  - Tap the cards in order (or press 1–8; Backspace undoes the last one). Feedback marks each place and shows the right syllable under a wrong one. The log names the series only after the answer.
  - A series given back in full makes the next one a syllable longer (up to 10); 10 series per game. Pausing replaces the series being heard with a new one.
  - Settings: starting length 2–6; syllable set; slow, normal or fast.
  - Scored at 5 × the series length per syllable in its right place, × 1.1 for the "a" set or 1.25 for sound-alikes, × 0.9 slow or 1.15 fast.
  - Win animation at the end: the answer panel glows and light runs along the results.
- **Errand List** (Memory): hear (or read) a list of errands like "pick up the red cup, then the blue box", then tap the items on the shelf in that order. Trains following multi-step instructions.
  - Items are simple drawn shapes (cup, box, ball, bottle, bag, book) in six colors on a wooden shelf. Each shelf uses only a few colors and objects, so every item shares its color or its object with another.
  - Spoken mode says the list once with the browser's `speechSynthesis` (reusing `listenback/speech.ts`), with a "turn your sound on" note; without a voice it falls back to text with a message. Text mode shows the list for 1.5 s + 0.9 s per errand and needs no sound.
  - Tap the items in order (Backspace or Undo takes one back). Feedback marks each step, names the right item under a wrong one, and repeats the list. The log names the errands only after the answer.
  - Settings: 2–8 errands; 6, 9 or 12 items on the shelf (a shelf too small for the list grows to fit); spoken or text. 8 lists per game.
  - Scored at 5 × the list length per step in the right order, × 0.9 / 1 / 1.15 for 6 / 9 / 12 items.
  - Win animation at the end: the shelf glows and light runs along the results.
- **Face Profiles** (Memory): meet people, each with a face, a name and a few facts (job, hometown, hobby); then answer questions about them. Trains memory for people.
  - Faces are drawn from simple shapes with Face Recall's `FaceSvg`, kept clearly different from each other (as in Name Tags); names and jobs come from Name Tags' lists, with new lists of hometowns and hobbies.
  - Study each person for the set time, or move on with Next (Enter).
  - One question per name and per fact, in six forms: name from face, face from name, fact from face, fact from name, face from fact ("Who is the pilot?") and fact from fact ("The person from Oslo: what is their hobby?"). The same person is never asked about twice in a row.
  - Four options; the other people's values come first, so the wrong options are real confusions. Answer by click or keys 1–4; a wrong answer shows the right one.
  - Settings: 2–6 people; 1, 2 or 3 facts each; 6, 10 or 15 s to study each person.
  - Scored at 20 per right answer × a people multiplier (0.9 for 2 up to 1.3 for 6) × study time (1.25 for 6 s, 0.85 for 15 s).
  - Win animation at the end: everyone's card pops back in one by one as a recap, and light runs along the results.
- **Word Stream** (Language): a short passage plays one word, or a small group of words, at a time in the same spot; then answer questions about it. Trains reading fast without losing the meaning.
  - Fifteen new passages of our own with three questions each, by difficulty: easy stories (about 80 words), medium stories (about 120) and hard explanations (about 160).
  - Groups of 2–3 words never run across a comma, a full stop or a paragraph. Long words and the ends of clauses, sentences and paragraphs stay up a little longer; the whole passage still takes exactly its set time.
  - The words swap in place inside a fixed window with two focus marks and no blank frame between them, so nothing flickers. A thin bar shows progress.
  - Adaptive speed: all three right → one step faster, one wrong → same, more wrong → one step slower (100–1000 wpm).
  - Settings: starting speed (150–600 wpm), words at a time (1–3), passages per game (3–5), difficulty, adaptive on/off.
  - Scored as average words per minute × share of questions right. The end screen shows the fastest speed with at least 2 of 3 right.
  - Win animation at the end: the card glows, light runs down the results and the speed bars fill in.
- **Column Reader** (Language): a passage appears line by line in a narrow column with a dot above the middle of each line; look only at the dots, take in each whole line, then answer questions. The column widens as you improve. Trains using a wider view to read with fewer eye stops.
  - Different from Reading Pacer: the line width adapts, not only the speed, and the eyes move straight down the column instead of along the lines.
  - Lines hold the set number of words, give or take one, and break between phrases where they can: after a comma or full stop, before words like "and", "of" or "the", and never after "the" or "of".
  - The current line shows in full, lines already read fade, and lines still to come show only their dot. After six lines the column starts again at the top.
  - Adaptive width: all three right → one word wider, one wrong → same, more wrong → one word narrower (1–8 words).
  - Settings: starting width (1–6 words), pace (relaxed 1.5 s, steady 1.1 s or brisk 0.8 s a line), passage length (short, medium or long; the passages are shared with Word Stream), adaptive on/off.
  - Scored as 50 × average words per line × share of questions right × pace (0.8 / 1 / 1.25). The end screen shows the widest column with at least 2 of 3 right.
  - Win animation at the end: the card glows, light runs down the results and the width bars fill in.
- **Word Span** (Attention): keep your eyes on a dot in the middle while two short words flash at the same time, one on each side; say whether they were the same, or pick the two you saw. The gap widens as you improve. Trains a wider reading span.
  - Different from Wide View and Edge Flash: real words on one line, as in reading, not symbols around the edge.
  - Words of 3–6 letters: the longer ones come from the Typing list, plus a new list of short everyday words, since Typing has almost none of three or four letters.
  - Same or different: half the pairs are the same word; a different word has the same length and, where possible, the same first letter. Which words: pick the two you saw from six of the same length.
  - The gap is measured in letter widths of a monospace font between the inner ends of the words. Two right in a row widen it one step (2 up to 40), a miss narrows it one step. The field is measured on screen so the gap never runs off a phone.
  - Each flash is timed by animation frames and followed by a mask of symbols. A pause during a flash deals new words.
  - Settings: question (same or different / which words), word length (3–6 letters), flash time (80–200 ms), flashes (20, 30 or 40).
  - Scored at 10 per right answer plus 2 per letter width of gap, × flash time (80 ms ×1.3 down to 200 ms ×0.85) × 1.25 for which words. The end screen shows the widest gap read reliably (2 of 3 right over at least 3 flashes at that gap or wider).
  - Win animation at the end: a bar opens out from the dot to the widest reliable span, and light runs along the results.
- **Word Pairs** (Memory): study pairs of unrelated words, like "lantern – river"; then see one word of each pair in a new order and pick or type its partner. Missed pairs come back until you know them all. Trains associative memory.
  - Different from Name Tags and Concentration: words linked to words, with no faces or card positions.
  - The words are concrete nouns from the Typing list, grouped by kind (food, animals, places, tools…). Words of the same kind, or starting with the same three letters, are never paired.
  - Study each pair for the set time, or move on with Enter. The test asks every pair in a shuffled order, never the same pair twice in a row.
  - Pick mode: four options, the wrong ones being partners from other pairs, so they are real confusions (keys 1–4). Type mode: one wrong letter is forgiven in words of five letters or more.
  - After each round the missed pairs are shown again for 2 s each and asked once more. After four misses a pair is shown with its answer and left out.
  - Settings: pairs (4, 6, 8, 10, 12 or 16), study time per pair (2, 3 or 5 s), answer mode (pick or type), test direction (forward or both ways).
  - Scored at 20 per question right the first time, 10 on the second try, 5 on the third and 2 on the fourth, × 1.5 for typed answers.
  - Win animation at the end: every pair links up again in turn as a recap, colored by how soon you knew it.
- **Story Recall** (Memory): read a short story once, at your own pace; after a short delay, answer questions about its details: who, where, when, how many and in what order. Trains remembering what you read.
  - Different from Word Stream (speed) and Conversation Quiz (what was meant): here you read at your own pace and the questions are about details, after a delay.
  - Six story templates of our own (a market morning, an evening train, a garden party, a runaway dog, a bake sale, a hill walk). Every name, place, time and number is drawn fresh, so a replay needs fresh memory.
  - Questions spread over who, where, when, how many and what, plus one "what came right after…?" question in medium and long stories. The wrong options come from other details of the same story first (the other people, the other places), then from the template's lists.
  - Type mode: articles, "o'clock" and number words are handled ("seven" = "7"), and one wrong letter is forgiven in words of five letters or more. Order questions are always picked.
  - The delay is filled with easy sums (not scored) and shows a countdown ring. The reading time is shown at the end but not scored.
  - Settings: story length (short, medium or long: 4, 6 or 8 questions), delay (none, 30 s or 60 s), answer mode (pick or type), stories per game (1–3).
  - Scored at 10 per detail remembered × delay (none 1, 30 s 1.3, 60 s 1.6) × length (1, 1.1, 1.2).
  - Win animation at the end: the card glows and a bar for each kind of detail fills in.
- **Where Was It?** (Memory): several different objects are placed around a board; after a short look they move to a tray, and you put each one back where it was. Trains memory for what was where.
  - Different from Flash Grid, where all tiles are alike, and What's New, where you only spot an addition: here each object has to go back to its own spot.
  - Fourteen objects of our own drawn from simple shapes (key, cup, star, leaf, bell, umbrella, fish, house, moon, mushroom, boat, tree, kite, apple). The tray is shuffled so it gives no hint.
  - Grid placement: a 5 × 4 grid, and an object dropped on an occupied square sends the other one back to the tray. Free placement: anywhere on the board, with objects kept apart when dealt.
  - Drag objects, or tap one and then its spot. Placed objects can be picked up and moved again before checking. Keyboard: 1–9 pick from the tray, arrows move a marker, Enter places or checks, Backspace takes one back.
  - After Check, right objects get a green ring; wrong ones a red one, with a dashed line to a faint copy where they belonged.
  - Settings: objects (3–12), grid or free placement, study time per object (0.6, 1 or 1.5 s, at least 2 s in all), rounds (3, 5 or 8), adaptive count (one more after a perfect round, one fewer after two or more misses). A pause during the look deals a new layout.
  - Scored at 10 per object in its square (free placement: 10 within 6 units, falling to 0 at 25), × the count (0.85 for 3 up to 1.3 for 12).
  - Win animation at the end: every object of the last round hops back home in turn.
- **Number Pyramid** (Attention): rows of numbers form a pyramid, each row wider than the one above. Look only down the middle; each row shows briefly, then type the items at its left and right ends. Trains taking in a whole line at once, as in fast reading.
  - Different from Word Span: the gap widens row by row within one pyramid as your eyes move down, and you report both ends.
  - The gap is measured in letter widths of a monospace font. Rows widen evenly from 2 up to the widest gap that fits your screen (at most 44).
  - Only the current row is shown: a dot on the middle line, its two ends for the set time, then a mask. Rows already done keep only their dot, colored by how many ends were right.
  - Type the left end, then the right (the cursor moves on by itself; Backspace goes back) and press Enter. Letters skip look-alikes such as I, O and Q.
  - Settings: content (digits, letters or two-digit numbers), rows (5–10), time per row (150, 250, 400 or 600 ms), pyramids per game (2, 3 or 5). A pause during a row shows it again with new items.
  - Scored at 5 per right end plus 1 for every 4 letter widths of gap, +5 when both ends of a row are right, × row time (150 ms ×1.3 down to 600 ms ×0.85). The end screen shows the widest row with both ends right.
  - Win animation at the end: the whole last pyramid builds up row by row as a recap.
- **Both Sides** (Attention): keep your eyes on a dot in the middle while two shapes, one on each side, keep changing. Press when they match. Trains your wide field of view.
  - Match on shape, on color, or on both. In "both" mode about a third of the non-matches share only the shape or only the color, so you have to check both.
  - About one change in four is a match, never two in a row, and neither side ever shows the same shape twice running, so something visibly changes every time.
  - The gap steps from 24% to 92% of the field: two catches in a row widen it, a missed match narrows it.
  - Respond with Space or J, a tap on the field, or the big Match button (fires on press). A press with no match counts as a false alarm.
  - Settings: match on (shape, color, both), starting gap (narrow, medium, wide), change speed (slow 1000 ms, medium 750 ms, fast 520 ms), sides (left–right, top–bottom, mixed: they swap after each match), round length (45, 60 or 90 s).
  - Scored at 10 per catch plus up to 18 more for wider gaps, −5 per false alarm, × change speed (slow ×0.85, fast ×1.2). The end screen shows the widest gap caught and your median reaction time.
  - Win animation at the end: a bar opens out from the middle to the widest gap you reached.
- **Edge Motion** (Speed): patches of drifting dots sit in a ring around the middle of the screen. All drift the same way except one; keep your eyes on the middle and tap the odd patch. Trains noticing movement in side vision, so you need fewer eye stops per line.
  - Different from Drift Dots, which shows one cloud in the middle: here the dots in each patch all move together, and the task is to spot the patch whose direction is off.
  - The odd patch is turned 90° from the rest at first, down to 12°. The ring starts at 38%, 54% or 70% of the way out and moves out to 86%. Two right answers in a row move a level up, alternately further out or a smaller angle; a wrong answer or none moves a level down.
  - The ring turns from trial to trial and the shared direction is random, so neither the spot nor the direction can be guessed. The odd patch lands on each spot equally often, never twice running.
  - Tap the patch or press its number. After each answer, arrows show which way every patch drifted.
  - With reduced motion on, the board explains before you start that the game needs movement, and the dots move at half speed.
  - Settings: patches (4, 5, 6 or 8), viewing time (1000, 600, 400 or 200 ms), starting distance (near, middle, far), trials (20, 30 or 40). A pause replays the trial with new patches.
  - Scored at 10 + 20 × distance + (90° − angle) ÷ 3 per right patch (18 at the start, 53 at the hardest), −5 per wrong patch or no answer, × patches (4 ×0.85 … 8 ×1.15) × viewing time (1000 ms ×0.8 … 200 ms ×1.4).
  - Win animation at the end: the stage glows, the last patches light up in turn and light sweeps along the level chart.
- **Ring Reader** (Attention): keep your eyes on a dot while letters flash in a ring around it, then a marker points to one spot: which letter was there? Trains reading further from where you look, so you need fewer eye stops per line.
  - Different from Wide View and Center & Edge: the ring's distance from the center is what adapts, not the flash time. Letters show for 150 ms, too short to move your eyes, then a mask covers them.
  - The ring grows from 16% to 80% of the half width: two right answers in a row widen it, a miss brings it closer. Letters grow with distance so they stay readable.
  - All around, or left and right only (like the start and end of a line). The marker goes to the direction asked about least so far, so every direction gets its share.
  - Answer by tapping one of six letters or typing it. Letters leave out look-alikes such as I/J/L and O/Q/C/G, and the shell's shortcut keys (N, P, S, X), so typing an answer never pauses or restarts the game.
  - New shared viewing setup in `src/core/viewing/`: match a box to a bank card and enter how far you sit, and distances show in degrees of viewing angle (it follows browser zoom). Without it, distances show as a share of the screen width. Saved once for every game that uses it.
  - Settings: letters in the ring (4, 5, 6 or 8), starting distance (near, middle, far), directions (all around, left and right), trials (20, 30 or 40). A pause deals the trial again.
  - Scored at 10 + 40 × the ring's radius (as a share of the half width) per right letter, 16 to 42, × letters (4 ×0.9 … 8 ×1.15). The end shows the widest ring read reliably in each direction (at least 2 tries there, two thirds right).
  - Win animation at the end: the widest ring you read reliably draws itself and its letters pop in.
- **Tight Letters** (Attention): keep your eyes on a dot while three letters flash off to one side; name the middle one. Trains picking letters out of a crowd in side vision, which limits how much you can read at a glance.
  - Different from Ring Reader: the distance from the center stays fixed and the spacing between the letters shrinks. It shares Ring Reader's letter set, letter sizing and the viewing setup, so the distance shows in degrees once you've done it.
  - Spacing runs from 3 down to 0.92 letter widths, centre to centre. Each side has its own staircase: two right in a row squeeze that side's letters closer, a miss spreads them out.
  - Side: left, right, or both. In both, the side is random with half on each and never more than 3 in a row, so looking ahead doesn't help. Letters flash for 150 ms, then a mask; the answer buttons only appear once asked.
  - When you name an outer letter instead of the middle one, the feedback says so, and the end counts these mix-ups.
  - Settings: distance from the dot (near, middle, far), starting spacing (wide, medium, tight), side (left, right, both), trials (20, 30 or 40). A pause deals the trial again.
  - Scored at 10 + 20 × (3 − spacing) per right letter, 10 to 52, × distance (near ×0.9, far ×1.15). The end shows the tightest spacing read reliably on each side (at least 2 tries there, two thirds right).
  - Win animation at the end: each side's tightest group pops in letter by letter.
  - The shared letter styles move from Ring Reader's stylesheet into their own file.
- **Same as Last? Overdrive** (Speed): a faster Same as Last? with three answers. Is each symbol the same as the last one, the same as the one before that, or neither? Trains processing speed and updating.
  - Its own game page; it uses Same as Last?'s symbols, streak multiplier and styles.
  - The first two symbols are only shown ("Remember this one… and this one"); answering starts with the third. You have 2 s per symbol, with a bar running down under it; no answer in time counts as a miss.
  - Each kind comes up about a third of the time, never more than 3 in a row. When the last two symbols are the same, a third one matches both and counts as "last" (two back can't come up then, so it is drawn a little more often the rest of the time).
  - Settings: 45, 60 or 90 s, 4, 5 or 6 symbols. ← / 1 last, ↓ / 2 two back, → / 3 neither, or three buttons.
  - Scored at 15 per right answer × the streak multiplier (×1 to ×5) − 20 per wrong answer or miss, scaled to a minute, × 0.9 / 1 / 1.1 for 4 / 5 / 6 symbols. The end shows right answers for each kind.
  - Win animation at the end: the stage glows, the per-kind results rise in and light sweeps along the strip of results.
- **Match Back Overdrive** (Memory): a harder Match Back. Each card has a picture and a color; answer whether it matches the card two before on picture, on color, on both, or on neither. Trains working memory under a heavier load.
  - Its own game page; it uses Match Back's card faces, streak multiplier, card pile and styles. The color is dealt apart from the picture, from six colors of our palette.
  - The first two cards are only shown; the round clock starts with the first card to answer. Each answer comes up about a quarter of the time, never more than 3 in a row.
  - Lures: a feature that differs from two back copies the card just before 40% of the time (when that one differs too), so answering from the last card gets caught. The log marks these, and the end counts lure mistakes.
  - Settings: 45, 60 or 90 s; 4, 6 or 8 pictures; 4, 5 or 6 colors. Keys 1 picture, 2 color, 3 both, 4 neither, or four buttons.
  - Scored at 15 per right answer × the streak multiplier (×1 to ×5) − 20 per wrong answer, scaled to a minute, × 0.9 / 1 / 1.1 for the pictures and again for the colors. The end shows right answers for each kind.
  - Win animation at the end: the stage glows, the per-kind results rise in and light sweeps along the strip of results.
- **Two Rules Overdrive** (Attention): a harder Two Rules. The card lands in one of four corners, each with its own question: is the number even (top left), is the letter a vowel (top right), is the number greater than 5 (bottom left), is it a capital letter (bottom right)? Trains task switching under a heavier load.
  - Its own game page. It uses Two Rules' switch arranger (exact share of moves, capped runs), streak counting, response handling, point values and styles.
  - About 60% of cards move to another corner, any of the other three. Letters are A, E (vowels) and B, D, G, H, R, each as a capital or small letter; all have clearly different capital and small shapes, so the case question is about shape, not size. Numbers 2–9. Every question is yes half the time, independent of the others.
  - 3 s per card, 300 ms between cards. Settings: 45, 60 or 90 s; rules shown, or hidden while playing (they still show before the start, while paused and at the end).
  - Scored at 30 per right answer + 20 per 5 in a row − 30 per wrong answer − 15 per miss, scaled to a minute, × 1.25 with rules hidden. The end shows right answers per corner and how much slower you were just after a move.
  - Win animation at the end: the corners turn green and each one's result pops in, one after another, while light sweeps along the strip of results.
- **Bumper Path** (Spatial): a board of diagonal bumpers shows briefly, then hides. A ball sits at a gate on the edge; tap the gate where it will leave after bouncing off the hidden bumpers. Trains spatial memory and mental simulation.
  - The engine is a pure path tracer: each bumper turns the ball 90°, so every path is reversible and a ball always leaves, never by the gate it came in.
  - Bumpers are placed at random. The launch gate is chosen so the path bounces at least min(3, the most any gate gets) times, and only shows once the bumpers are hidden.
  - After each answer the bumpers come back, the cells the ball bounced in light up, the path draws itself from gate to gate and the right exit (and a wrong pick) is marked. Enter, Space or the button goes on.
  - Settings: board 4×4 to 7×7, 3 / 5 / 7 / 9 bumpers, look time 2 / 4 / 6 s, 8 / 12 / 16 rounds. A pause freezes the look time.
  - Scored at 10 + 5 per bumper + 5 per bounce for each right exit, × 1.25 / 1 / 0.85 for a 2 / 4 / 6 s look. The end shows right exits grouped by bounces.
  - Win animation at the end: the board glows with the last path on it, and the results by bounces rise in.
- **Clue Lineup** (Logic): put items in a row from clues like “Red is somewhere left of Blue” or “Green is not at either end”. Trains deductive reasoning.
  - The generator picks a random lineup and adds true clues in random order until only that lineup fits (checked against every ordering), with clues that give a spot away tried last. Then it drops each clue the others make unnecessary. Every puzzle has exactly one answer and every clue is needed; a unit test checks both for every size and clue set.
  - Clue types: basic (somewhere left of, at one of the ends, not at either end, first / last / nth from the left) or all (adds next to, not next to, right before, somewhere between).
  - Items have their own color and shape, shown in the clues too. Tap items or press 1–7 to fill the row from the left; tap a spot to pick it, then an item to put there or another spot to swap; Backspace takes the last one back; Enter checks.
  - A wrong check costs points and marks the clues your row breaks. Show answer fills in the answer and scores nothing for that puzzle.
  - Settings: 3–7 items, basic or all clues, 3 / 5 / 8 puzzles.
  - Scored at 20 per item for each solved puzzle − 15 per wrong check, × 1.2 for all clue types.
  - Win animation at the end: the clues glow and the last lineup hops, item by item.
- **Sums & Letters** (Memory): check a quick sum, then remember the letter that follows. After several, recall all the letters in order. Sets get longer as you improve. Trains holding information while you work on something else (an operation span task).
  - Each sum is shown with an answer that is right half the time; a wrong one is off by 1, 2 or 10 and never below 0. Easy: single digits; medium: a two-digit number ± a digit; hard: a product ± a digit. ← wrong, → right, or the buttons; no answer in time counts as wrong.
  - Letters come from 12 easy-to-tell-apart consonants with none of the shell's shortcut keys. Each shows for 1 s.
  - Recall: type or tap the letters in order; Space (or Don't know) leaves a spot blank, Backspace goes back, Enter is done. The feedback shows each letter right or wrong, with the right one under a miss.
  - A perfect set with at least 85% of its sums right makes the next set one letter longer (up to 9); half or fewer letters right makes it one shorter (down to 2).
  - Settings: starting set size 2–5, sum difficulty, 3 / 5 / 8 s per sum, 4 / 6 / 8 sets. A pause freezes the sum and letter timers.
  - Scored at 5 × set size per letter in its right spot. Letters count in full when at least 85% of that set's sums are right and are scaled down below (no sums right, no points), so skipping the sums doesn't pay. × 0.8 / 1 / 1.25 for the sums and × 1.2 / 1 / 0.85 for 3 / 5 / 8 s.
  - Win animation at the end: the stage glows and the step dots light up one by one.
- **Word List** (Memory): read a list of words one at a time, do a short distracting task, then type every word you remember in any order. The same list comes back for another try, so you can see it stick. Trains learning and recalling long lists.
  - Different from Sequence Recall and Errand List: the list is longer than you can hold in mind at once, order doesn't matter, and there is a delay.
  - 100 concrete nouns of our own in ten topics; no two are within one letter of each other (and long words not within two), so a typo can only mean one word. Grouped lists use four topics with an even share each, shuffled together; unrelated lists take as few words per topic as possible.
  - The delay is 20 s of easy sums (right or wrong? ← / →, or the buttons).
  - Recall: type a word and press Enter. Exact words and small typos that can only mean one list word count (one letter off from 4 letters, two from 7). A known word that isn't on the list is marked as not on the list; saying a word again costs nothing. After each try the whole list shows, in order, with the words you got.
  - Settings: 8 / 12 / 16 / 20 words, 1 / 2 / 3 s per word, 1–4 tries, grouped or unrelated, delay on or off.
  - Scored at 10 per word recalled on each try − 10 per word not on the list, × 1.2 / 1 / 0.9 for 1 / 2 / 3 s per word, × 1.15 for unrelated words and × 1.1 with the delay. The end shows words per try as a small chart and which third of the list you remembered best.
  - Win animation at the end: the stage glows and the words-per-try bars grow one after another.
- **Memory Walk** (Memory): walk through a small house, room by room. Each stop shows an item to remember there; then walk the route again and say what was at each stop. Teaches the memory palace technique (method of loci).
  - A fixed house plan (hall, living room, kitchen, bathroom, bedroom) with a 20-stop route that never changes, drawn as a map with a dashed path and numbered stops, so you can learn it. Fewer stops use the start of the route. Only the items change: 40 easy-to-picture things.
  - Before the start, a tip explains how to picture each item doing something odd at its stop and walk the route in your head.
  - The walk: each stop lights up on the map with its item for 2, 4 or 6 s. The walk back: the asked stop pulses and you pick from six choices (the item, three others from the walk, two that weren't on it; keys 1–6) or type it (exact, or one letter off in names of 5+ letters; Don't know is allowed). Each answer shows the right item for a moment.
  - Settings: 5 / 8 / 12 / 16 / 20 stops, 2 / 4 / 6 s per stop, recall order (forward, backward, random), answer mode (pick, type).
  - Scored at 10 per right item and 3 for an item from the walk at the wrong stop, × 1 / 1.2 / 1.3 for forward / backward / random, × 1.2 for typing, × 1.25 / 1 / 0.85 for 2 / 4 / 6 s. The end shows right answers per room.
  - Win animation at the end: the map glows and every item pops back into its place, stop by stop, colored by how you did.
- **Greenhouse Rush** (Attention): 2–5 plant pots, each filling at its own speed toward its own target band, with only pots − 1 taps able to run at once. Tap (or press 1–5) to start and stop watering; stopping inside the band blooms the plant for points plus a streak bonus (capped at +100), overfilling drowns it and leaving it waiting too long wilts it. Later plants fill faster with narrower bands. Settings for pots, 60/90/120 s, fill speed and band width; everything runs on the pausable clock.
- **Edge Watch** (Attention): a continuous run with a steady middle task (press when the disc turns orange; on hard, leave purple changes alone) and faint edge lights at irregular times and positions, never twice in a row from nearby. A light press goes to the earliest open light within 1.5 s; anything else is a false alarm. Score is lights noticed plus a speed bonus minus false alarms, multiplied by the share of the middle task done right and the settings (brightness, distance, middle difficulty, 60/90/120 s). The end shows a map of noticed and missed lights and notes that it is not an eye test.
- **Remember To** (Memory): a prospective-memory game. After Start you study 1–4 reminders (card: “when you see the boat, press W”, which comes up twice; time: “at 1:30 on the clock, press E”, counted from 5 s early to 10 s late), then sort cards as animal or thing at a fixed pace with nothing reminding you. A clock can be opened at any time and each look is logged. The end lists every reminder with when it was done or missed. Game time runs on a pure pausable clock, so pausing never shifts a reminder.
- **Pickup Route** (Logic): five road maps where a van with limited fuel must collect 2–6 crates and bring them home, carrying 1, 2, 3 or any number at once. A breadth-first solver over the game's own rules (position, crates in the van, crates home) finds the shortest route; the fuel budget is that plus the chosen slack, so every map can be cleared. Arrow keys or tapping ringed junctions to drive, free undo, restart for a small cost, and a trail of the route driven.
- **Mosaic Fill** (Spatial): fill an outline exactly with 3–8 pieces. Each outline is grown cell by cell with no holes, then cut into connected pieces by region growing, so a solution always exists. Pieces are dragged from a tray and snap to the grid; with rotation (or rotation + flip) on they arrive turned and are turned back with buttons or R / F, even while dragging. Keyboard play with 1–8 and the arrow keys. Three outlines per game, scored per outline plus a speed bonus under par on the pausable clock.
- **Harbor Route** (Logic): plan a boat’s full route across a harbor grid, turn by turn, past patrol boats moving in fixed patterns, then press Go and watch the deterministic run. A breadth-first search over (square, turn) finds the fewest turns (waits included) and sets the moves allowed; generation keeps only harbors where that exists and the plain shortest route is caught. Patrols keep to separate water. Draw by tapping ringed squares or with the arrow keys, Space to wait, a turn slider to see the patrols at any moment, and the plan is kept after a catch.
- **Rail Switcher** (Attention): trains in station colors enter a random branching network (3–8 stations, one switch fewer); flip switches so each reaches its own station. A train takes each switch the way it points when it gets there. Stations open one by one over the first 70% of the round, trains come quicker (5.6 s → 2.6 s apart) and run up to 35% faster. Each station and train also carries a symbol, so color is never the only cue. Time-driven engine on the pausable clock.
- **Twin Words** (Speed): two columns of look-alike words or numbers, like form / from or 48261 / 48621. Mark each row as same or different, working down as fast as you can. Trains quick, accurate word recognition.
  - Pages of 8 rows with the current row marked. A new page comes up as soon as the last row is answered.
  - A different row has one change: two neighbors swapped, a character replaced by a look-alike (b / d, m / n, 3 / 8) or a character dropped. About half the rows match, with never more than 4 of the same answer in a row.
  - A changed word is mostly not a real word, so half of the matching rows show the same misspelling on both sides. Spotting a typo in one column therefore says nothing about the answer: the two sides have to be compared.
  - After a wrong answer the row turns red, and in a missed different row the first difference is underlined.
  - Settings: words, numbers or mixed; 4, 6 or 8 characters; 45, 60 or 90 s. Words come from the Anagram Rush list.
  - Left / right arrow keys or two big buttons. The clock stops while paused.
  - The summary shows right rows, accuracy, right rows a minute, the median time, differences missed and matching rows marked different. Every row is logged with both sides and the kind of change.
  - Scored at 10 per right row − 15 per wrong row, scaled to a minute, × 0.8 for 4 characters and × 1.25 for 8.
  - Win animation at the end: the page glows and light runs down the rows.
- **Sense or Nonsense** (Language): short sentences appear one at a time. Answer as fast as you can whether each one makes sense, like "An hour is longer than a minute" or "A library has many lions to read". Trains reading for meaning at speed.
  - 300 sentences of our own in a content file, by length: short (3–5 words), medium (6–8) and long (9–12), half of them nonsense. No trivia: anyone should agree on the answer. Many come in pairs that differ by a word or two, so the wording alone does not give the answer away.
  - Every 10 sentences are half sense and half nonsense, with never more than 4 of the same answer in a row. No sentence comes up twice in a round; if you read them all, the round ends early.
  - Settings: short, medium, long or mixed sentences; 60, 90 or 120 s.
  - The summary shows words read per minute (only sentences answered right count), accuracy and the median time. Every sentence is logged with the answer and time.
  - Scored at 10 per right answer − 15 per wrong answer, scaled to a minute, × 1.3 for medium and mixed sentences and × 1.7 for long ones.
- **Real Word?** (Language): strings of letters appear one at a time. Is it a real word or a made-up one, like "planet" or "plomet"? Answer as fast as you can. Trains instant word recognition.
  - Real words come from the Anagram Rush list. Made-up words are other words from it with 1, 2 or 3 letters changed (close, medium or far), a vowel for a vowel and a consonant for a consonant. Every run of three letters in the result also occurs in a listed word, so it can be pronounced.
  - No real word is marked as made up: results are checked against a wider list (ENABLE plus the Debian American and British word lists, names included), cut down to the words the generator could reach. `scripts/build-real-word-list.mjs` rebuilds it, and a test fails if the Anagram Rush list changes without that.
  - Real and made-up words come up at even odds, with never more than 4 of a kind in a row. No word is used twice until all of that length have been.
  - Settings: 4, 5, 6, 7 or 8 letters or mixed; close, medium or far; 45, 60 or 90 s.
  - The summary shows the median time for real and for made-up words, and accuracy. Every word is logged, made-up ones with the word they came from.
  - Scored at 10 per right answer − 15 per wrong answer, scaled to a minute.
  - Win animation at the end: the stage glows and light sweeps along the strip of results.

## [1.32.0] - 2026-12-22

### Added
- **Drift Dots** (Speed): a cloud of dots moves on screen. Some drift together in one direction while the rest move at random. Say which way the group is drifting. Trains motion sensitivity.
  - 100 dots in a circle. On every step (60 a second, on a fixed clock) exactly the set share of dots, picked anew each step, moves the signal way; the rest move the same distance in random directions. Each dot lives 12 steps and then reappears somewhere random, and a dot that leaves the circle comes back in on the other side, so no single dot can be tracked.
  - The share of dots moving together starts at 50% and follows a 2-down-1-up staircase: ×0.8 after two right answers in a row, ×1.25 after a wrong answer or no answer, between 2% and 100%. It settles where you are right about 71% of the time. The summary reports this as your threshold: the geometric mean of the last 6 reversals, leaving out the first 2.
  - Higher levels show the dots for less time: 85% of the viewing time at 20% together or less, 70% at 10% or less.
  - 4 or 8 directions; viewing time 2000, 1000 or 500 ms; 30, 50 or 80 trials. Directions come up equally often, in random order.
  - Arrow keys, or tap a button on the ring around the cloud. With 8 directions, press two arrows together for a diagonal (within 120 ms), or use the number pad (8 up, 9 up-right, …). You can answer while the dots move or up to 5 s after they show; an answer before they appear is ignored with a nudge. Pausing replays the trial with a new cloud.
  - With reduced motion on, the dots move at half speed, and a warning shows on the board and in the settings before play.
  - A chart below shows the share together on every trial (log scale) with the threshold as a dashed line. The summary shows the threshold, the lowest share answered right, accuracy, the median answer time, reversals and the top level.
  - Scored at 10 + 50 × (1 − share together) per right answer (35 at 50%, 55 at 10%) − 5 per wrong answer or no answer. × 1.3 for 8 directions; × 1.15 for 1000 ms and × 1.3 for 500 ms viewing time.
  - Win animation at the end: the stage glows, the ring buttons light up in turn and light sweeps along the chart.
- **Line Up** (Attention): two short line segments are shown, one above the other, and the lower one is shifted a tiny bit left or right. Say which way. Trains fine visual acuity (Vernier acuity).
  - The lines are drawn on a canvas at the screen's own pixel size. The shift is measured in screen pixels, and fractional shifts are drawn with antialiasing (partly lit pixel columns), so it can go down to 0.05 px. The pair sits at a random sub-pixel spot up to 40 px either side of the middle, and the gap between the lines changes (4, 10, 18 or 28 px), so neither the screen edge nor a fixed gap can be used as a guide.
  - The shift starts at 4 px and follows a 3-down-1-up staircase: ×0.8 after three right answers in a row, ×1.25 after a wrong answer or no answer, between 0.05 and 16 px. It settles where you are right about 79% of the time. The summary reports this as your threshold: the geometric mean of the last 6 reversals, leaving out the first 2.
  - Display time unlimited (the lines stay up until you answer), 500 or 200 ms (then you have 4 s to answer); 40, 60 or 80 trials. Sides and gaps come up equally often, in random order. Timed displays end in the frame nearest their time, like Look Away.
  - Left / right arrow keys or two big buttons. An answer before the lines appear is ignored with a nudge. Pausing replays the trial at a new spot.
  - A chart below shows the shift on every trial (log scale) with the threshold as a dashed line. The summary shows the threshold, the smallest shift answered right, accuracy and the median answer time. The log records the screen's pixel ratio.
  - Scored at 400 ÷ the threshold in screen pixels (100 at 4 px, 400 at 1 px, 1600 at 0.25 px), × 1.15 for 500 ms and × 1.3 for 200 ms. Results depend on the screen: compare only against your own past runs.
  - Win animation at the end: the stage glows, the buttons light up and light sweeps along the chart.
- **Faint Find** (Attention): a faint striped patch fades in and out in one of four spots on a grey field; tap where it was. Two right answers in a row make the next patch fainter and each miss makes it stronger, so the game settles at the faintest contrast you can still see. Trains contrast sensitivity.
  - Each trial: 0.7–1.3 s on the dot in the middle, then the patch (stripes under a soft round fade, at a random angle) fades in and out at the top, left, right or bottom spot. Answer by tapping the spot or with the arrow keys, during the patch or up to 4 s after it starts. An answer before the patch is ignored with a nudge. Spots come up equally often, in shuffled blocks of four.
  - Contrast follows a 2-down / 1-up staircase (it settles where you are right about 71% of the time): it starts at 25%, steps ×√2 until the second reversal and ×2^¼ after that, between 0.2% and 50%. The game ends after 6, 8 or 12 reversals (or 10 trials per reversal). The threshold is the geometric mean of the contrasts at the reversals, leaving out the first two.
  - Settings: stripe width fine / medium / coarse (5, 10 or 20 px a cycle), flash time 250, 500 or 1000 ms, length short / medium / long (6, 8 or 12 reversals).
  - The patch is drawn on a canvas at the screen's pixel density with luminance contrast worked out in linear light, and every pixel is dithered, so contrasts below one 8-bit step still show on average and the patch averages out to exactly the field's grey. No flicker: the patch rises and falls smoothly (up to 120 ms each way), and its contrast never goes above 50%.
  - A chart shows the staircase on a log scale: every trial marked right, wrong or no answer, reversals ringed, and the threshold as a dashed line at the end. The result screen gives the threshold as a percentage, and says that results depend on the screen and room light, so compare only with your own past runs.
  - Scored at 100 points per halving of the threshold below 64% (300 at 8%, 500 at 2%, 600 at 1%). × 1.2 for 250 ms flashes, × 1.1 for 500 ms.
  - Win animation at the end: the field glows and light sweeps along the staircase.
- **Shade Spotter** (Attention): a grid of tiles in one color, with one tile a slightly different shade. Tap it before time runs out. The grid grows and the difference shrinks as you improve. Trains color discrimination and fast visual search.
  - Colors are picked in OKLCH, and the odd tile differs from the rest in hue, lightness or saturation only, by a set distance in OKLab (Δ, shown as ΔE × 100), so a step looks about the same size for every color and for every kind of difference. Both colors are always inside the sRGB gamut and still differ once rounded to 8 bits. The tiles sit on a neutral grey frame.
  - Each kind of difference keeps its own Δ: it starts at 12, goes ×0.8 after a tile found on the first tap and ×1.25 after one that took wrong taps, between 0.4 and 16. The grid starts at 3×3 and grows by one every 4 tiles found, up to 8×8.
  - Settings: difference hue / lightness / saturation / mixed (a random kind for each grid), round length 30, 60 or 90 s, and a **color-vision friendly** mode that uses only lighter or darker tiles, whatever the difference setting says.
  - A wrong tap takes 2 s off the clock; the grid stays up until you find the tile. Tiles are buttons, so Tab and Enter work too. The clock stops while paused.
  - The summary shows tiles found, points, median find time, and for each kind the smallest Δ found on the first tap and the Δ it ended at, with the hardest kind (the one that ended highest) marked. The log records every grid, tap and the per-kind results.
  - Scored at 10 + 20 for every halving of Δ below 16 per tile found (18 at Δ12, 50 at Δ4, 70 at Δ2, 90 at Δ1). × 1.1 for mixed.
  - Win animation at the end: the grid glows, the last odd tile is marked and light sweeps across the tiles.
- **Left or Right** (Spatial): a hand, a foot, a figure or a car is shown turned at an angle. Say whether it is a left one or a right one. Trains mental rotation of familiar shapes.
  - Original drawings: the back of a hand (nails showing), a footprint seen from above, a figure seen from behind raising one arm, and an open-top car seen from above with the driver on one side. Each is drawn as a right one; a left one is its mirror image.
  - Half the trials are left ones; shapes and angles come up equally often, in random order, and the same shape at the same angle is not shown twice in a row.
  - 90° steps (0°, 90°, 180°, 270°) or any angle (steps of 30°); 16, 24 or 40 trials; any mix of hands, feet, figures and cars.
  - ← / → keys or two big buttons. The summary shows accuracy, the average time to a right answer, and the average times for upright and upside-down pictures (these usually differ: turning a picture in your head takes longer the further it is turned).
  - Scored at 50 per right answer + a speed bonus (par 1.5 s on average, up to +100% / −50%) − 50 per wrong answer, × 1.2 for any angle.
  - Win animation at the end: the stage glows and light sweeps across the answer buttons.
- **Turned Map** (Spatial): learn where a few items sit on a small map. The items vanish and the map turns; put each one back where it belongs on the turned map. Trains spatial memory with rotation.
  - 2–8 items, each a different shape in its own color, on different cells of a 4×4, 5×5 or 6×6 grid. The map is shown upright for 2 s + 0.8 s per item; Enter, Space or the Ready button ends the study time early.
  - Then the items vanish and the map turns around its middle, clockwise: by 90°, 180° or 270° (each comes up equally often, in random order) or by any angle from 20° to 340° in 5° steps. An orange N marker and edge on the map's top turn with it, so you can tell how far it went. With reduced motion on, the map jumps straight to its angle.
  - Put the items back one at a time, in random order: the item asked for is shown below the map, and you tap its cell (or Tab to a cell and press Enter). A cell can hold only one item. Items stay upright on the turned map.
  - After the last item, each placement is ringed green or red, and a dashed line runs from each wrong one to the right cell, where the item shows faintly. The next round starts after 2.2 s.
  - 6, 10 or 15 rounds. Pausing while the map is shown or turning replays the round with a new layout (same turn); pausing while placing keeps your placements.
  - A row of round markers fills in as you go (green for a perfect round, partly filled by the share right). The summary shows items right, accuracy, perfect rounds and how many cells off the misses were on average.
  - Scored at 10 per item put back right + 10 per perfect round. × 1.3 for any angle; × 1.15 for 5×5 and × 1.3 for 6×6.
  - Win animation at the end: the stage glows, light sweeps across the map from its top corner and the round markers light up in turn.
- **Juggle Numbers** (Memory): numbers appear on a row of balls, then the balls are juggled about. When they land, type the numbers in their original order. Trains working memory under distraction.
  - Each round: a different digit (0–9) on each ball, shown for 1 s + 0.6 s per ball with the place numbers underneath, then the juggle. Every 280 ms two free balls trade places, one on a high arc and one on a low arc so they never meet, and several pairs are in the air at once. The numbers ride along, so the new order competes with the one you are holding. A juggle never ends with every ball back where it started.
  - When the balls land they go blank, and you type the numbers with the number keys or the on-screen keypad (Backspace deletes, Enter or ✓ when done). Forward: in the order shown, left to right; reverse: right to left.
  - The answer is marked place by place: a number counts only in its own place. The reveal marks each box right or wrong, shows the right number under a wrong one, and the balls slide back into their first order.
  - 3–8 balls; juggle for 3, 6 or 10 s; forward or reverse; 8 rounds. Everything runs on the pausable game clock, so pausing freezes the balls in the air.
  - The numbers aren't logged until the round is answered (the log is on screen while you play). Each round logs what was shown, what was wanted, what you typed and how many trades the juggle had. At the end the log gives the share right for each place in the answer.
  - With reduced motion on, the balls fade out of one place and into the next instead of flying.
  - Scored at 5 × the number of balls for each number in its right place (25 a number with 5 balls, 40 with 8). × 1.25 reverse; × 0.9 for a 3 s juggle, × 1.15 for 10 s.
  - Win animation at the end: the stage glows and light sweeps across the balls and the answer boxes.
- **Directions** (Spatial): start at a crossing on a street map, facing one way. Follow a series of turns and moves in your head, then tap where you end up. Trains navigation.
  - A plain street map drawn as SVG blocks. The start shows as a dot with an arrow for the way you face. Directions are relative to you: "Turn left, go 2 blocks", "Go straight 1 block", "Turn right, go 3 blocks" and, now and then, "Turn around, go 1 block".
  - Routes always stay on the map and never end where they started. Moves are 1–3 blocks, and "go straight" or "turn around" never comes twice in a row.
  - Directions come one at a time, with dots showing progress. Written ones stay up for 1.6 s + 0.4 s per block. Spoken ones are read aloud by the browser. If the browser cannot speak, they are written instead (with a note in the settings, the log, and no spoken bonus).
  - 3–10 steps per route; 5×5, 6×6 or 7×7 streets; written or spoken; map shown or hidden while the directions are given; 5, 8 or 12 routes.
  - Tap a crossing, or move a marker with the arrow keys and press Enter or Space. The real route is then drawn, with a green ring at the right crossing and a cross where you picked; Enter or Space goes on. Pausing swaps in a new route.
  - Scored at 20 per step for each route ended at the right crossing (100 per route at 5 steps), × 1.1 for 6×6 and × 1.2 for 7×7, × 1.3 with the map hidden and × 1.1 for spoken directions. The summary shows accuracy, how far off the misses were and the average time to answer.
  - Win animation at the end: the map glows and light runs across the blocks from corner to corner.
- **Drive & Spot** (Attention): steer along a winding road while signs pop up at its edges. Tap every sign that matches the target before it goes by. Trains attention while moving.
  - The road is drawn from above with the car near the bottom. Its bends come from two slow waves with random phases, so every drive is different; it starts straight and eases into the curves. The car always steers faster than the road bends.
  - Steer with ← → or A / D, or hold the ◀ ▶ buttons under the road (touch). Leaving the road turns the car orange and makes the stage pulse; the log records how long you were off.
  - Signs stand on posts just outside both edges. The target (a shape in a color, e.g. "blue diamond") is shown above the road for the whole drive. About a third of the signs match it. Most of the others share its shape or its color, so a glance isn't enough.
  - Tap a sign to catch it, or press Space for the nearest one on screen. A matching sign turns green; any other sign gets a red cross and costs points. A matching sign that scrolls off untapped is a miss.
  - Slow, medium or fast (90, 130 or 175 units/s); 60, 90 or 120 s; few, some or many signs (every 2.6–3.6, 1.8–2.6 or 1.1–1.7 s). No signs in the first 1.5 s.
  - Time-based: the road scrolls on the pausable game clock in fixed steps, so it plays the same at any frame rate, and Pause freezes it. With reduced motion on, the road never goes faster than 70 units/s, the center dashes and other moving stripes are left out, the speed multiplier is ×1, and a note shows in the settings and on the board before play.
  - The summary shows targets caught (of those that went by), wrong taps, the share of time on the road, times off the road and the median time from a sign appearing to its catch.
  - Scored at 15 per sign caught + the share of time on the road (up to 100) − 10 per wrong tap − 5 per time you left the road. × 1.2 medium / × 1.4 fast, × 1.1 some / × 1.25 many signs.
  - Win animation at the end: the stage glows and a row of the signs you caught lights up one after another.
- **Card Shift** (Logic): sort each card onto one of four piles by the cue shown above it: shape, color or count. The cue changes often, and sometimes the rule reverses. Trains cognitive flexibility.
  - Unlike Hidden Rule, the rule is never hidden: a cue badge (an icon and a word, each rule in its own color) sits above every card. The challenge is that it changes on about 25%, 45% or 65% of cards ("sometimes", "often", "very often"). Exactly that share of cards switch, at random places, always to one of the other two rules.
  - Reversals (on by default): a quarter of the cards (never the first) carry a striped, dashed cue with ⇄ and "opposite": the card goes on the pile opposite the one it matches (1 ↔ 4, 2 ↔ 3).
  - Pile i is shape i, color i and i + 1 symbols. Every card points to a different pile under each rule, so the answer always depends on the cue. The same card never comes twice in a row.
  - 3 s per card; no answer in time is a miss. After each card a ✓ or ✗ shows briefly, the pile you chose lights up, and after a mistake the right pile is outlined. Then a short blank pause before the next card. Runs on the pausable game clock.
  - 30, 50 or 80 cards. Tap a pile or press 1–4.
  - Each card is logged with its cue (switch and reversal marked), the pile chosen and the time. At the end the log gives accuracy on switch vs repeat cards, the switch cost (median right-answer time after a switch minus after a repeat), and accuracy on reversed vs normal cards, with how many reversed cards went on the matching pile (forgot to reverse).
  - Scored at 10 per right sort + a speed bonus (10 for an instant answer, falling evenly to 0 at 2.5 s) − 10 per wrong pile or miss. × 0.9 sometimes, × 1.15 very often; × 1.2 with reversals.
  - Win animation at the end: the stage glows and light sweeps across the piles.
- **Listen Back** (Memory): hear a stream of spoken cards and press Match when a card is the same as the one N steps back. An audio-only N-Back that trains working memory.
  - Cards are spoken with the browser's own speech voice (`speechSynthesis`), never shown: Ace, Two, Three, Four, Six, Seven, Jack and Queen, picked to sound different from each other. A local English voice is used when there is one. If the browser has no voice, the board says so and the round waits instead of playing silently.
  - Runs on the N-Back engine: each block has 20 + N cards with exactly 6 matches and no accidental ones; adaptive N goes up after a block with 2 or fewer errors and down after one with 6 or more.
  - Start at 1-, 2-, 3- or 4-back; 2, 3, 5 or 8 blocks; slow, normal or fast pace (a new card every 3, 2.5 or 2 s); adaptive on or off.
  - Space, M or J, or the big Match button. Pausing silences the voice, and a card cut off early is spoken again on resume.
  - Scored like N-Back: 20 × N per hit − 20 × N per false alarm, × 0.9 slow and × 1.2 fast.
  - Win animation at the end: the stage glows, the speaker's sound waves light up one after another and the Match button glows.
- **Card Back** (Memory): playing cards are dealt one at a time. Say whether each one matches the card N back, by suit, by rank, or both. Trains working memory.
  - Match on **suit** or **rank**: answer Match or No. Match on **suit & rank**: choose between same suit, same rank, both (the same card) and neither.
  - The first N cards are only shown ("Remember this one"); then every card waits for an answer. There is no clock, but answer times are logged. Cards already dealt sit face down in a pile in the corner.
  - Each round has exact shares, in random order. Suit or rank rounds: 40% matches, and half of the rest share the other feature (same rank in a suit round, same suit in a rank round) as a lure. Suit & rank rounds: 25% same suit, 25% same rank, 15% the same card, 35% neither. A card never repeats the one just before it unless it is meant to.
  - Our own four-color deck drawn as SVG: black spades, red hearts, amber diamonds, green clubs.
  - 1-, 2-, 3- or 4-back; suit, rank or suit & rank; 20, 30 or 40 cards. ← or F for No and → or J for Match; keys 1–4 for Neither / Suit / Rank / Both. After a wrong answer the right button is outlined.
  - Scored at 10 × N per right answer, × 1.5 for suit & rank. The summary shows accuracy, the median answer time, the best streak and accuracy per kind of card, plus lure errors in suit and rank rounds.
  - Win animation at the end: the stage glows, the last five cards fan out and light up in turn, and light sweeps along the strip of results.
- **Face Recall** (Memory): a face is shown for a moment. After a short wait, pick it out of a lineup of look-alikes. Trains face recognition.
  - Faces are drawn from simple shapes (no photos): face shape, skin, hair style, hair color, eyes, brows, nose and mouth, each with 4–6 looks. Every other face in the lineup differs from the one you saw in exactly 3, 2 or 1 of these features (low, medium or high similarity), and no two faces in a lineup are the same.
  - The face shows for 2.5 s, then the screen is blank for 1, 3 or 6 s (a bar shows the wait), then the lineup of 4, 6 or 9 faces appears; 10, 15 or 20 rounds.
  - The first two rounds show the lineup just as the face was shown. After that, a third of the rounds draw every face in the lineup from a slight angle (features shifted, the far ear hidden) and a third change a detail on every face (glasses on or off, smile or not), in random order. Pose and details are always the same for the whole lineup, so they are never a clue.
  - Tap a face or press its number key (1–9). A wrong pick shakes and the right face is outlined. The log names the features the wrongly picked face had changed. The summary shows right picks for each kind of round (same view, turned, detail changed), the median time to a right pick and the best streak.
  - Scored at 20 × (faces − 1) per right pick (60 / 100 / 160 for 4 / 6 / 9 faces), × 1 / 1.3 / 1.6 for low / medium / high similarity and × 1 / 1.1 / 1.2 for a 1 / 3 / 6 s wait.
  - Win animation at the end: the stage glows and light runs across the lineup, face by face.
- **Conversation Quiz** (Language): read or listen to a short conversation between two people, then answer three questions about what was said and what was meant. Trains comprehension and social reasoning.
  - 24 conversations of our own, 8 per level, each with 3 multiple-choice questions and a short explanation shown after you answer. Easy: the answers are said outright. Medium: some answers need two lines put together. Hard: people hint, refuse politely, use sarcasm or hide how they feel, and the questions ask what they mean.
  - Difficulty easy, medium, hard or mixed (easy first, hard last); 3, 5 or 8 conversations per game, all different.
  - Show: transcript (chat bubbles), transcript + audio (lines appear as they are read aloud), or audio only (two speaker badges, the one talking pulses). Audio uses the browser’s speech synthesis with two different English voices where available, otherwise one voice at two pitches. Play the conversation again as often as you like before the questions. Pausing stops the voice; resuming repeats the line that was cut off. Where the browser can’t speak, the game says so and shows the text instead.
  - The conversation is hidden while you answer. Options are shuffled each game. Tap an answer or press 1–4; Enter or Space goes on, R replays.
  - The log records each answer with the option picked and the right one, how long you spent on each conversation and any replays. At the end the board lists each conversation’s result and the number of perfect ones.
  - Scored at 40 / 60 / 80 per right answer for easy / medium / hard conversations, × 1.25 for audio only (only if the audio really played).
  - Win animation at the end: the card glows and light runs down the list of conversations.

### Changed
- **Flash Grid**: custom games, unlimited show time, and row and column labels.
  - Custom games: 1–50 boards, a starting grid from 3×3 to 10×10, any number of starting tiles that lights at most 40% of that grid, and a show time from 0.1 to 30 s. The grid can grow up to 10×10 (7×7 in a standard game).
  - Unlimited show time, in standard and custom games: the tiles stay lit until you press **Ready**, then go dark and you tap the ones you remember. The log shows how long you studied each pattern.
  - Letters for columns and numbers for rows around the grid: on grids of 7×7 and up by default, or always, or off. The log now names tiles the same way (C2 instead of r2c3).
  - The difficulty multiplier covers the new choices: × 0.5 for unlimited show, up to × 1.5 for very short ones, and 0.1 per step of starting grid. The standard choices score as before.

### Fixed
- **Hidden Rule**: the card to sort no longer shows up blank.

## [1.31.0] - 2026-12-16

### Added
- **Schulte Table multiplayer**: a Solo / Local versus / Online picker on the game page. Solo play, scoring and logs are unchanged; multiplayer rounds aren't scored or logged.
  - **Local versus**: two copies of the same board side by side on one computer, a 3-second countdown, and the first to find every value wins. Player 1 plays with W A S D + Space or F, player 2 with the arrow keys + Enter or L (or the number pad); two keyboards work too, and so do taps on a tablet. Keeps a win count, with a Rematch button.
  - **Online**: race 2 or more friends over WebRTC, peer to peer. The host gets a 4-digit room code for guests to type in; if the code server can't be reached, copy-and-paste codes work with no server at all. Everyone gets the host's board from a shared seed, then a countdown, live standings and a final ranking. A player who leaves doesn't end the round for the others.
  - The multiplayer rooms live in a reusable module (`src/core/multiplayer`) that other games can opt into, and they are only downloaded when a multiplayer mode is picked.
- **Typing** (Speed): type what is shown as fast and as accurately as you can before time runs out. Numbers, English, Chinese (typed as pinyin) or Japanese (typed as romaji).
  - Modes: single keys (digits, letters, hanzi or kana); for numbers also **sequences**, runs of 6–10 digits with no symbols or spaces (e.g. `4071938`); words (figures such as `-27`, `3.14`, `1,500`, `07:45`, `45%` for numbers), or sentences (lines of figures for numbers). Rounds of 30, 60 or 120 s.
  - Chinese shows each character with its pinyin; Japanese shows kana with romaji, and the usual kanji spelling above words and sentences. The part of the spelling you have typed lights up as you go.
  - Romaji takes the common spellings: `shi`/`si`, `tsu`/`tu`, `chi`/`ti`, `fu`/`hu`, `ja`/`zya`/`jya`, `kya` or `kixya`, a doubled consonant or `xtu` for っ, and `n` for ん before a consonant (`nn` or `n'` before a vowel, y, n or at the end). Pinyin is typed without tones, `v` or `u` for ü, in either case.
  - A Chinese or Japanese IME works too: typing the characters or kana counts the same. Letters fed into a composition are taken as they are typed, and replaced by the IME's characters when it commits.
  - A wrong key is not taken: it flashes and counts as a mistake, and you type the right one to go on. A habit space between items is not a mistake. Paste is blocked.
  - Keyboard: N starts a round (and a new one after the end), Esc leaves the typing field and Esc again pauses, P resumes. If the field loses focus mid-round, the next key brings it back and is typed, so letters like N, P or X never restart, pause or stop the game by accident. The shortcuts are listed in the game's "Keyboard shortcuts" panel.
  - Speed in your choice of unit, picked with a switch on the board (before or during a round, remembered in this browser): **WPM** (5 keystrokes = 1 word), **keys/min** or **keys/s** (right key presses; romaji or pinyin letters for Chinese and Japanese). The stats bar and the end screen follow it; the session log always records all three.
  - **Online races** (the Online picker on the game page): race 2 or more friends over WebRTC, peer to peer, with the multiplayer rooms from Schulte Table (join with a 4-digit room code, or copy-and-paste codes). The host's settings deal the same text to everyone from a shared seed (30 keys, 8 sequences, 15 words or 3 sentences), all start after a 3-2-1 countdown, and live standings show everyone's keystrokes and mistakes. First to type it all wins; the host can end a race early. Races are not scored or logged, like other multiplayer rounds.
  - Works on phones: tap the text or the field to bring up the keyboard. Live speed, accuracy and the time left; the upcoming items are shown below.
  - Scored at 1 per keystroke (counted by the romaji or pinyin spelling) + 1 more per keystroke of every item with no mistake − 3 per mistake, scaled to a minute.
  - Win animation at the end: the stage glows and light sweeps across the chips.
- **Steady Trace** (Attention): a ring wanders around the board, changing speed and direction. Keep your pointer or finger inside it. Trains smooth eye tracking and steady hand control.
  - Every 1–2.4 s the ring picks a random spot to head for (a little toward the edges), a random wobble and a new speed, and its turn rate and speed ease toward them, so it moves in smooth curves that cross the whole board and never repeat. Near a wall it steers back toward the middle.
  - Every 10 s the ring speeds up (×1.1), shrinks a little (×0.94, down to 70%) and changes course more often and more sharply (6 stages).
  - Large, medium, small, smaller or smallest ring; slow, medium, fast, faster or fastest; 30, 60 or 90 s rounds. Mouse, touch or pen (a finger counts while it touches the screen), or arrow-key mode: steer a dot with the arrow keys, two at once for diagonals. At faster and fastest the dot speeds up too, so it always outruns the ring.
  - The ring waits in the middle for 1.5 s before it moves, so you can get on it; that time isn't scored. It glows green while you're inside.
  - The summary shows time on target (seconds and share), the longest streak, the average distance from the center (as a share of the radius) and the top stage. Streaks of 3 s or more are logged.
  - Scored at 10 per second inside + 15 for every full 5 s of one unbroken streak. × 1.15 / 1.3 / 1.45 / 1.6 for a medium / small / smaller / smallest ring and × 1.15 / 1.3 / 1.45 / 1.6 for medium / fast / faster / fastest.
  - With reduced motion on, the ring never goes faster than 45 units/s (the speed multiplier is then ×1), and a warning shows on the board and in the settings before play.
  - Runs on the pausable game clock in fixed steps, so it moves the same at any frame rate. Pause freezes and hides the ring.
  - Win animation at the end: the arena glows and light sweeps along the path you traced, green where you were inside.
- **Catch Point** (Speed): a ball rolls toward a finish line, then slides behind a cover before it gets there. Press when you think it crosses the line. Trains timing and the ability to predict motion.
  - Every trial has its own start, speed (90 units/s up to 140–215, rising over four levels), finish line and cover length. Behind the cover the ball keeps the speed it had when it went under, so the crossing can be worked out from what you saw.
  - Short or long cover (50–90 or 120–180 units hidden); 10, 20 or 30 trials. With speed changes on (the default), from level 2 the ball speeds up or slows down evenly while it's visible: 8%, 14% and 20% at levels 2, 3 and 4.
  - Press Space or J, or tap the track. A press before the ball starts rolling is ignored with a nudge; no press within 1 s of the crossing is a miss.
  - The ball is drawn with `requestAnimationFrame`, and its clock starts on the first rolling frame. Press times come from the input event's own timestamp (`performance.now()` clock). Pausing replaces the trial in progress with a new one, so a pause never ends up in a time and a replay can't be timed from memory.
  - After each press you see how early or late you were in ms, and a marker on the track shows where the ball really was. A chart below shows every trial (late above the line, early below).
  - The summary shows average and median error, your lean (median signed error: "you tend to press 33 ms late"), presses early vs late, the best press and how many were perfect (within 20 ms).
  - Scored at up to 100 per trial: 100 for a press right on the crossing, falling evenly to 0 at 300 ms early or late; 0 beyond that or for no press. × 1.2 long cover, × 1.15 speed changes.
- **Look Away** (Attention): a cue flashes on one side of the screen, then a small arrow shows briefly on the same side ("look toward") or the opposite side ("look away") before it's masked. Say which way it pointed. Trains fast eye movements and the ability to resist looking at a sudden flash.
  - Each trial: 1–2 s on the + (with the rule shown above), a 150 ms flash in one of the two side boxes, a 50 ms gap, then the arrow for the current display time, then a mask (all four arrows on top of one another) until you answer. No answer within 3 s of the arrow is a timeout. An answer before the arrow appears is ignored with a nudge.
  - The display time adapts: ×0.85 after a right answer, ×1.25 after a wrong one or a timeout, between 33 ms and 1 s. Toward and away trials keep separate display times, and the summary reports the final one for each.
  - Toward, away or mixed (half each, shuffled); starting display time 500, 300 or 150 ms; 20, 40 or 60 trials. Rules, flash sides and arrow directions each come up equally often.
  - Arrow keys or four on-screen buttons (in a cross). The start screen suggests sitting about an arm's length (50–60 cm) from the screen.
  - Every phase change is drawn with `requestAnimationFrame` and committed inside the frame, and ends in the frame nearest its time, so the arrow's on-screen time averages out to the time asked for. Answer times come from the input event's own timestamp on the `performance.now()` clock and are measured from the arrow's first frame. The log records how long each arrow was really shown. Pausing throws away the trial in progress and replays it with a new wait.
  - A chart below shows the display time of every trial on a log scale, one line per rule, with each answer marked right, wrong or timed out. The summary shows accuracy (overall and per rule), the median time to a right answer, and the final display time for toward and for away.
  - Scored at 10 + 2000 ÷ the display time in ms per right answer (14 at 500 ms, 30 at 100 ms, at most 60) − 10 per wrong answer. × 1.2 away, × 1.3 mixed.
  - Win animation at the end: the stage glows and light sweeps along the chart.

## [1.30.0] - 2026-12-15

### Added
- **Reaction Lights** (Speed): press the moment a light comes on, or press the key for the one of several lights that comes on. Trains simple and choice reaction time.
  - Simple mode (one light; Space, J or tap) or choice mode with 2, 3 or 4 lights (F J · F J K · D F J K, digits 1–4, or tap the light); 10, 20 or 40 trials.
  - The wait before each light is 1 s plus a random extra (exponential, capped at 4 s), so it can't be timed. Each light comes on equally often.
  - Pressing before the light, or under 100 ms after it (too fast to be a reaction), is a false start: it costs points and the trial is replayed with a new wait. No press within 1.5 s is a miss.
  - Times come from the key or touch event itself and the light is drawn in the first frame after the wait, so they are as close to the real reaction as the browser allows. Pausing throws away the trial in progress and replays it, so a pause never ends up in a time.
  - After every press you see your time in ms; a chart below the lights shows every trial and your median. The summary lists median, mean, best and spread (standard deviation).
  - Scored at 30 per right press + a speed bonus from the median (par 300 ms with one light, 400 / 450 / 500 ms with 2 / 3 / 4; −50% to +100%) − 20 per false start − 30 per wrong light − 10 per miss. × 1.1 / 1.2 / 1.3 for 2 / 3 / 4 lights.
  - Full keyboard play, with the game's keys in the shortcuts panel.
  - Win animation at the end: the stage glows and light sweeps along the chart.
- **Target Tap** (Speed): round targets pop up at random spots and shrink away. Tap or click each one before it's gone. Trains hand-eye coordination and aiming speed.
  - Large, medium or small targets; 30 or 60 s rounds; optional decoys (red ✕ targets you must not hit, about 1 in 4 once a real target is up).
  - Adaptive: every 4 hits in a row raise the level, so targets get smaller, live shorter, come quicker and appear farther from the last one (15 levels). Letting a target shrink away lowers the level.
  - Targets shrink to a quarter of their size over their life, and a hit counts against the current size. Up to 3 on the board at once, never overlapping.
  - Works with mouse, touch and pen. Hits register on pointer-down, and touch gets a little extra hit area.
  - Each hit logs its time, how close to the center it was, and the target's distance and width (for Fitts' law). The summary shows hits, hits per second, accuracy, average time to hit, center accuracy and the top level.
  - Scored at 20 per hit + up to 10 for hitting dead center + 30 per level above 1 at the highest level reached − 30 per decoy − 5 per tap on empty space − 5 per target let go. × 1.15 medium, × 1.3 small, × 1.1 with decoys.
  - Pause freezes the clock and hides the targets. The shell's keyboard shortcuts work (N, P, X, …).
  - Win animation at the end: the arena glows and light sweeps over every spot you hit.

## [1.29.0] - 2026-12-15

### Added
- A **GitHub** link in the header bar, to the project's source code.
- A **Report a bug / suggest a game** link on the home page, under the intro text.
- Issue forms on GitHub for bug reports, new game ideas and improvements.

## [1.28.0] - 2026-12-15

### Added
- **Schulte Table** can be played entirely from the keyboard:
  - The arrow keys move a cursor over the grid (wrapping at the edges), Home / End jump to the ends of the row, and Enter or Space picks the cell. The cursor starts on the centre cell and stays where it is after a pick, also when the grid reshuffles.
  - On the game page: N starts a new game, P pauses / resumes, Esc pauses (or, in Settings, returns to the game), X stops, S opens Settings and ? shows the shortcuts. A "Keyboard shortcuts" panel lists them all.
  - Mouse and touch play look the same as before: the cursor ring only shows when you use the keyboard.
- Settings radio buttons show a focus ring when reached with the keyboard.

## [1.27.0] - 2026-12-05

### Added
- **Shape Sequences** (Logic): a row of shapes changes by a rule in size, color, rotation or count. Pick the shape that comes next. Trains inductive reasoning.
  - 1, 2 or 3 rules at once; 10, 15 or 20 puzzles; no time limit, or 20 s or 10 s per puzzle.
  - Rules: size grows, shrinks or alternates; colors repeat in a cycle of 2 or 3; the shape turns 45° or 90° a step, either way; the count goes up or down by one, or alternates. Features without a rule stay the same along the row.
  - Rotation rules use an arrow or an L shape, so every turn is plain to see.
  - Four choices. Each wrong one gets exactly one feature wrong (mostly a changing one), so they are all near misses, and no two choices look alike.
  - Tap a choice or press 1–4. After every answer the right tile fills the gap and the rules are spelled out.
  - Scored at 40 + 20 per rule for a right answer (60, 80 or 100) + a speed bonus of up to 30 per answer, falling to 0 at par (7, 10 or 13 s) − 20 per wrong answer or timeout. × 1.1 for 20 s, × 1.25 for 10 s.
  - Win animation at the end: the stage glows and light sweeps across the choices.

## [1.26.0] - 2026-12-05

### Added
- **Fish Feeding** (Memory): fish swim around a pond. Feed each one exactly once, though fed fish look just like hungry ones. Trains working memory and divided attention while things move.
  - Start with 3–8 fish; slow, normal or fast swimming; 5, 8, 10 or 12 rounds.
  - Fish swim in lazy curves at slightly different paces, crossing over and under each other, and turn back at the edges. They move on the game clock, so Pause freezes them.
  - Adaptive (on by default): a round with no double feeds adds a fish, a round with 2 or more takes one away. Turned off, every round adds a fish. Past 12 fish, the fish swim 10% faster per step instead.
  - Tapping a fish drops a little food where it was; a double feed shows a ✗. The session log only counts fed fish, so it never tells you which ones have eaten.
  - Scored at 5 × the number of fish in the round for each fish fed (a round of 4 earns 80, a round of 8 earns 320) − 20 per double feed. × 0.85 slow, × 1.2 fast.
  - Win animation at the end: the pond glows and light sweeps across the fish.

## [1.25.0] - 2026-12-05

### Added
- **Stepping Stones** (Memory): a hopper jumps across stones scattered in a pond, then stops. Retrace its path by tapping the stones in the same order. Trains spatial working memory.
  - Start at 2–6 hops; 6, 8, 10, 12, 14 or 16 stones; 8, 12, 16 or 20 paths; slow, normal or fast hops; forward or reverse (from the last landing back to the first).
  - The stones are placed again before every path, at irregular spots that never overlap, so you can't lean on fixed positions. Stones stay big enough to tap on a phone.
  - Adaptive: a retraced path makes the next one a hop longer (up to 12); a wrong tap ends the path and makes the next one a hop shorter (down to 2).
  - From 5 hops, the hopper sometimes comes back to a stone it already landed on, but never straight back to the one it just left.
  - Taps are ignored while the hopper is still jumping. Pause freezes it mid-hop, and with reduced motion it jumps from stone to stone without gliding.
  - After a slip, the stones show the landing numbers of the path, with the stone that was due marked.
  - Scored at 5 × the path's length per hop of every retraced path (3 hops earn 45, 6 hops earn 180) + 5 per right tap before a slip. × 1.3 for reverse, × 0.9 slow / × 1.15 fast, × 0.85 for 6 stones up to × 1.15 for 16.
  - Win animation at the end: the pond glows and light sweeps across the stones.

## [1.24.0] - 2026-12-05

### Added
- **Letter Grab** (Language): a grid of letters. Drag through neighboring letters to spell as many words as you can before time runs out. Trains word finding.
  - 4×4 or 5×5 grid; 60, 90, 120 or 180 s; shortest word 4 or 5 letters. Diagonals count, and each letter can be used once per word.
  - Every grid holds plenty of words: a few words from the Anagram Rush list are laid along random paths, the rest is filled by English letter frequency, and the grid is solved and rebuilt until it holds at least 20 words on 4×4 (9 with 5+ letters) or 40 on 5×5 (20 with 5+ letters).
  - Three ways to enter a word: drag through the letters and let go; tap letters one by one and tap the last one again; or type it and press Enter (the grid shows the path it found). Sliding back onto the letter before takes the last one off. Clear and Send buttons, Esc and Backspace too.
  - Says what happened to each word: points, already found, too short, not in the word list, or can't be traced in the grid. Mistakes cost nothing.
  - Finding every word ends the round early. At the end you see every word you found and every word you missed, and the log lists the missed ones.
  - Scored by word length (4 letters 40, 5 letters 60, 6 letters 90, 7 letters 130, 8 letters 180) plus 5 points per percent of the grid's words found. × 1.3 for 60 s down to × 0.85 for 180 s, × 0.9 for 5×5, × 1.1 for 5+ letters.
  - Win animation at the end: the grid glows and light sweeps across the letters, then over the words you found.

## [1.23.0] - 2026-12-04

### Added
- **Match Back** (Memory): picture cards are dealt one at a time. Is each one the same as the card two before it? A quick timed run that trains working memory.
  - Timed round of 45, 60 or 90 s, with 4, 6 or 8 different cards. Each card has its own shape and color; two new faces (a hexagon and a ring) join the Same as Last? symbols for the 8-card set.
  - The first two cards are shown on their own ("Remember this one"), then you answer every card after them. A face-down pile in the corner shows cards have gone by.
  - About 40% of cards match the one two before, never more than 4 matches or 4 non-matches in a row. About 30% of the others repeat the card just before, so holding only the last card gets caught.
  - ← or the No button, → or the Yes button. Answers are taken on press, and a short blank gap separates cards.
  - The summary and log show how many matches you caught and how often you called a repeat of the last card a match.
  - Scored at 10 per right answer × a streak multiplier (×1 to ×5, up one every 5 in a row) − 20 per wrong answer, scaled to a minute. × 0.9 for 4 cards, × 1.1 for 8.
  - Win animation at the end: the stage glows green and light sweeps along the strip of results.

## [1.22.0] - 2026-12-04

### Added
- **Meaning vs Ink** (Attention): two words appear. Does the meaning of the left word match the ink color of the right word? Answer yes or no as fast as you can. Trains response inhibition.
  - Timed round of 45, 60 or 90 s. 3 to 6 colors.
  - 25%, 50% or 75% of cards are conflict cards, where the right word names a different color than the ink it is printed in. On half of the conflict cards that should be answered "no", the right word is the left word itself: the words match, the ink doesn't.
  - Half the cards are matches, never more than 4 yes or 4 no answers in a row.
  - ← or the No button, → or the Yes button. Answers are taken on press, and a short blank gap separates cards.
  - The summary and log show the conflict cost (how much slower your right answers are on conflict cards) and your accuracy on them.
  - Scored at 10 per right answer × a streak multiplier (×1 to ×5, up one every 5 in a row) − 20 per wrong answer, scaled to a minute. × 0.9 to × 1.1 for 3 to 6 colors and × 0.9 / × 1.1 for 25% / 75% conflict.
  - Win animation at the end: the stage glows green and light sweeps along the strip of results.

## [1.21.0] - 2026-12-04

### Added
- **Ball Tracker** (Attention): some identical balls light up, then all of them move around. When they stop, tap the ones that lit up. A multiple-object tracking game.
  - 8 rounds. 6, 8, 10, 12 or 14 balls; 2 to 6 targets, always leaving at least 2 balls that are not targets.
  - Targets light up for 2 s (a different color, a ring and a blink, so color is not the only cue). Then the balls move for 5, 8 or 12 s at slow, normal or fast speed. They bounce off the walls and off each other and turn a little now and then, so paths can't be guessed from a straight line.
  - Tap as many balls as there are targets; tap a picked ball again to take it back. The answer shows found targets in green, missed ones dashed and wrong picks in red.
  - Adaptive targets (on by default): one more after a perfect round, one fewer after missing two or more.
  - Movement is a time-stepped simulation on the game clock, so Pause freezes the balls where they are. With "reduce motion" on, they still move (the movement is the game) but the blink and other effects are reduced.
  - The log shows each round's targets, how many you found and the next round's target count.
  - Scored at 5 × targets per target found and 10 × targets per perfect round, so tracking more is worth more. × 1.3 fast (× 0.8 slow), × 0.85 to × 1.3 for 6 to 14 balls, × 1.15 moving 12 s (× 0.9 for 5 s).
  - Win animation at the end: the arena glows green and light sweeps across the balls.

## [1.20.0] - 2026-12-04

### Added
- **Hidden Rule** (Logic): sort each card under one of four key cards. You are only told right or wrong; work out whether the rule is color, shape or count. The rule changes without warning.
  - Key cards: 1 red triangle, 2 green stars, 3 amber crosses, 4 blue circles. Every card dealt points to a different key under each rule, so right or wrong always tells the rules apart.
  - The rule changes to another one after about 5, 8 or 10 right sorts in a row: give or take one, drawn for each rule, so counting can't tell you exactly when. 32, 48 or 64 cards. Rules in play: color and shape (one symbol per card), or color, shape and count (1–4 symbols).
  - Tap a key card or press 1–4. The sorted card drops onto its key card with right or wrong.
  - Nothing on screen gives the rule or its changes away while you play: the session log shows each card, the key you chose and right or wrong, and rules worked out are only counted at the end. At the end the log shows the rules in order with the cards each covered, and the strip marks sorts by the old rule in amber.
  - The summary shows rules worked out, accuracy, sorts by the old rule (perseverative errors) and how many cards the first rule took. The first wrong sort after a change is how you find out, so it is never counted as perseverative; going on with the old rule after that is.
  - Scored at 20 per right sort, + 40 per rule worked out, − 30 per sort by the old rule after a "wrong" has shown it changed, − 10 per other wrong sort. × 1.2 when the rule changes after about 5 (× 0.9 after about 10), × 0.85 with color and shape only.
  - Win animation at the end: the draw area glows green and light sweeps along the strip of results.

## [1.19.0] - 2026-12-04

### Added
- **Two Rules** (Attention): a card with a letter and a number appears in the top or bottom half. Top: is the number even? Bottom: is the letter a vowel? A task-switching game.
  - 24 or 48 cards, or as many as you can answer in 60 or 90 s.
  - 25%, 50% or 75% of cards land in the other half from the one before, so the rule changes. Exactly that share, in random order, so a switch is about as likely after a switch as after a repeat; never more than 8 switches or repeats in a row.
  - Letters are A, E, U (vowels) and G, K, M, R; numbers are 2–9. Each question's answer is yes half the time, independent of the other.
  - 3 s per card, with a short blank between cards. ← / → or the No / Yes buttons; keys pressed during the blank are ignored.
  - The log shows every card, whether the rule switched, your answer and your time. The summary shows accuracy, median time and the switch cost: how much slower you are just after the rule changes, with accuracy for switch and repeat cards.
  - Scored at 30 per right answer, + 20 every 5 in a row, − 30 per wrong answer and − 15 per timeout. Card rounds add a speed bonus or penalty against a 1 s median (the bonus is paid in full from 90% right and shrinks to nothing at 50%, so guessing fast doesn't pay); timed rounds are scaled to a minute instead. × 1.15 for 75% switches (× 0.9 for 25%).
  - Cards and the countdown run on the game clock, so they freeze on pause.
  - Win animation at the end: the stage glows green and light sweeps along the strip of results.

## [1.18.0] - 2026-12-04

### Added
- **Which Is Bigger** (Math): two expressions side by side, such as 7 × 8 and 9 × 6. Tap the bigger one, or Equal, as fast as you can.
  - Timed round of 45, 60 or 90 s. Operations: + and −, × and ÷, or all four. Numbers: small (+ − up to 20, × ÷ up to 9), medium (up to 99 and 12) or large (up to 499 and 25). Whole numbers, never negative.
  - The two values are close (within 20% of each other), so the answer has to be worked out, not guessed from the size of the numbers.
  - Equal on or off. When on, about 1 in 5 pairs are equal, written a different way (never the same sum with its numbers swapped), using numbers from the same range so they don't stand out.
  - Tap a side, or press ← / →; ↓ or = for Equal. Each answer is shown worked out under the pair (for example 64 > 56).
  - The log shows every pair with both values, your answer and your time.
  - Scored at 20 per right answer, + 25 every 5 in a row, − 20 per wrong answer, scaled to a minute, × 1.2 for all four operations (× 1.1 for × ÷), × 1.3 for large numbers (× 0.8 for small) and × 1.1 with Equal on.
  - The countdown runs on the game clock, so it freezes on pause.
  - Win animation at the end: the stage glows green and light sweeps along the strip of results.

## [1.17.0] - 2026-12-04

### Added
- **Same as Last?** (Speed): symbols appear one at a time. Answer as fast as you can: is each one the same as the one just before?
  - Timed round of 45, 60 or 90 s. The first symbol stays up for a moment on its own, since there is nothing before it to compare.
  - 3, 4 or 6 symbols, each with its own shape and color. 33%, 50% or 67% of symbols repeat the one before, never more than 4 repeats (or changes) in a row.
  - ← or the No button for different, → or the Yes button for the same. A short blank between symbols makes a repeat show as a new card.
  - The log shows every answer with the two symbols, your time and your streak multiplier. The summary shows right and wrong answers, accuracy, right answers per minute, median time and best streak.
  - Scored at 10 per right answer × a streak multiplier (×1 for the first 5 in a row, ×2 for the next 5, up to ×5), − 20 per wrong answer, scaled to a minute, × 1.1 for 6 symbols (× 0.9 for 3).
  - The countdown runs on the game clock, so it freezes on pause.
  - Win animation at the end: the stage glows green and light sweeps along the strip of results.

## [1.16.0] - 2026-12-03

### Added
- **Falling Sums** (Math): problems fall down the screen in drops. Type the answer to clear a drop before it lands.
  - Several drops fall at once, in four lanes. The lowest one is highlighted, and an answer clears the lowest drop it matches. Answers on screen are always different from each other.
  - Every 4 drops cleared the level goes up: drops fall 8% faster (down to 3.5 s), come more often (from two on screen to four or five) and the numbers grow every other level.
  - A drop that lands costs a life, and the game ends when they run out (1, 3 or 5 lives).
  - Operations: + only, + and −, × and ÷, or all four (whole numbers, never negative). Starting speed: slow, normal or fast (12, 9 or 7 s to fall).
  - Keypad or keyboard. A right answer is taken as soon as it is typed, unless it could be the start of another drop's longer answer; then press Enter.
  - The log shows each drop cleared with how far down it was and your time, each answer that matched nothing, each drop that landed, and each level up.
  - Scored at 10 × level per drop, plus up to the same again for clearing it high up, − 10 per answer that matches no drop. × 1.2 for all four operations (× 1.15 for × ÷, × 0.9 for + only), × 1.25 fast (× 0.8 slow), × 1.3 with 1 life (× 0.8 with 5).
  - Drops move with the game clock, so they freeze on pause. They keep moving with "reduce motion" on, since the fall is the game; the pop and splash effects are reduced.
  - Win animation at the end: the field glows green and light sweeps across the keypad.

## [1.15.0] - 2026-12-03

### Added
- **Flock Arrows** (Attention): five arrows in a row. Answer the way the middle one points and ignore the others (a flanker task).
  - 20, 40 or 60 trials. In 30%, 50% or 70% of them the outer arrows point another way (exactly that share, never more than 4 of one kind in a row).
  - Left/right, or all four directions. With four, the outer arrows can point any other way.
  - Arrows still, or moving: the whole group drifts across the screen while you answer, in a direction unrelated to the answer. With "reduce motion" on, moving arrows stay still.
  - 2.5 s to answer each trial, with a random gap before the next one so it can't be timed. Keys pressed during the gap are ignored.
  - Arrow keys or the on-screen buttons (a cross-shaped pad for four directions).
  - The log shows every trial as arrows (for example →→←→→), the drift, your answer and your time. The summary shows accuracy, median time and the interference cost: how much slower you are when the arrows disagree, with accuracy for each kind.
  - Scored at 30 per right answer, a speed bonus or penalty against a 650 ms median, −30 per wrong answer and −15 per timeout, × 1.15 for 70% mixed (× 0.9 for 30%), × 1.2 for moving and × 1.15 for four directions.
  - Win animation at the end: the stage glows green and light sweeps along the strip of results.

## [1.14.0] - 2026-12-03

### Added
- **Flash Grid** (Memory): some tiles light up together for a moment, then go dark. Tap the same tiles, in any order.
  - Each board gives you one tap per lit tile. A perfect board adds a tile to the next pattern; a mistake takes one away (never below 3, at most 19).
  - The grid grows as patterns get bigger, so no more than 40% of it is ever lit: from the starting grid up to 7×7.
  - Settings: starting tiles (3–6), starting grid (4×4 to 7×7), show time (long 1.8 s, normal 1.2 s, short 0.8 s) and 8, 10, 12 or 15 boards.
  - After each board, right tiles stay marked, wrong tiles turn red and the tiles you missed are outlined.
  - The log shows each board's size before you play it, and the pattern, wrong and missed tiles and your time after. The summary shows perfect boards, your best pattern and the share of right taps.
  - Scored at 5 × the pattern size for each right tile (20 per tile on a 4-tile board, 40 on an 8-tile one) − 20 per wrong tile, × 1.2 for a short show or × 0.85 for a long one, and up to × 1.3 for a bigger starting grid.
  - Arrow keys move between tiles; Enter or Space taps.
  - Win animation at the end: the grid glows green and light sweeps across the tiles. Like every animation, it is reduced when "reduce motion" is on.

## [1.13.0] - 2026-12-03

### Added
- **Score history** on every game page: a graph of your scores, so you can see how you improve.
  - One graph per settings combination. Each combination scores differently, so they are never mixed on one line. The graph follows the settings you have chosen, and you can pick any other combination you have played.
  - Two views: **Each game** (every finished game) and **By day** (each day's average score, with the change from your first day to your latest). Days without games are skipped.
  - Tiles above the graph: games played, best, average of the last 10 and latest; or, by day, days played, first and latest day average and the change.
  - Hover, tap or use the arrow keys for each point's score, date, time and duration (by day: that day's best and number of games). Lost games are hollow dots, and the game you just finished is ringed. "Show as table" lists the same numbers.
  - "Clear" deletes the history for the selected settings only.
  - Scores are kept in this browser in their own store, up to 500 games per game, separate from the session logs, so clearing the logs no longer loses them. On first load it picks up the finished games already in your logs.

## [1.12.2] - 2026-12-03

### Fixed
- Pressing **New game**, Start or Restart no longer moves the board out of view. Closing the settings panel and removing the result banner used to shift the board while the clock was already running: on desktop it jumped up and could go partly off screen, and on phones it ended up low with its bottom cut off. Now the board stays where it was on screen, and the page scrolls just enough to show all of it. This applies to every game.

## [1.12.1] - 2026-12-02

### Fixed
- **Schulte Table**: with "Shuffle the grid after every correct tap" on, cells lit up wrong. The green hit flash landed on whatever number had moved into the tapped spot, and found numbers were no longer dimmed after each reshuffle. Found numbers now stay dimmed, and the reshuffle animation alone shows a correct tap. Without shuffle, a found cell also no longer brightens again when the next flash plays.

### Changed
- Each game's styles now live next to the game and load with it, rather than in one global stylesheet.
- CI: `actions/upload-artifact` 7.0.2 and `actions/download-artifact` 8.0.2.

## [1.12.0] - 2026-12-01

### Added
- **Number Sequences** (Logic): spot the rule and type the next number in the pattern. It sits in Logic because the work is finding the rule; the arithmetic is light.
  - Basic patterns: the same step each time (up or down), multiplying, and two sequences woven together. All patterns adds steps that grow, each number being the sum of the two before it, square numbers (with or without an offset), and alternating operations such as +3 then ×2.
  - 10, 15 or 20 puzzles. Puzzles go from level 1 to 4 over the game, with bigger numbers and steps. The same kind of pattern never comes twice in a row, and every number is a whole number from 1 to 9,999.
  - Type on the on-screen keypad or the keyboard. A right answer is taken as soon as it is typed; press Enter to submit anything else. After every answer the rule is shown, for example "✗ 9 → it was 8: each number is the sum of the two before it".
  - Every puzzle is in the log with its numbers, your answer, the right answer, the time and the rule. Before you answer, the log shows only the numbers. The summary shows accuracy, median time and your right answers per kind of pattern.
  - Scored at 40 points plus 10 per level for each right answer, a speed bonus or penalty against an 8 s median, and −25 per wrong answer, × 1.2 for all patterns.
  - Win animation at the end: the puzzle area glows green and light sweeps across the keypad. Like every animation, it is reduced when "reduce motion" is on.

## [1.11.0] - 2026-12-01

### Added
- **Odd One Out** (Attention): one tile in the grid is slightly different. Find it fast; the difference gets smaller every round.
  - The odd tile is a lighter or darker shade, a shape turned a little, or a shape a bit bigger or smaller. Pick one kind or mixed, where each round picks at random.
  - 10, 15 or 20 rounds on a 4×4, 5×5 or 6×6 grid. The difference shrinks by the same factor every round, from easy to hard: 16 to 3 points of lightness, 40° to 6°, or 32% to 6% size. Each round gets a new color, angle and position for the odd tile.
  - A wrong tap shakes the tile and costs points, and the round goes on until you find it. The grid stays hidden until Start.
  - Every round is in the log with how big the difference was, where the odd tile was (logged once it is found, so the log never gives it away), the time and wrong taps. The summary shows rounds found on the first try, median time and the finest difference you spotted first time for each kind.
  - Scored at 30 points for a find in round 1 and 10 more for each round after, a speed bonus or penalty against a median of 120 ms per tile (3 s on 5×5), and −20 per wrong tap, × a difficulty multiplier (4×4 ×0.9, 6×6 ×1.15, mixed ×1.1).
  - Win animation at the end: the grid glows green, the last odd tile stays marked and light sweeps across the tiles. Like every animation, it is reduced when "reduce motion" is on.

## [1.10.0] - 2026-12-01

### Added
- **Flip Grid** (Logic): each tap flips a tile and its neighbours. Turn every tile dark in as few moves as you can.
  - Boards from 3×3 to 7×7. With the plus pattern a tap flips the tile and the 4 beside it; with the square pattern, the tile and all 8 around it. Easy, medium or hard sets how scrambled the board starts.
  - Every board can be solved: it is dealt by tapping random tiles on a dark board. The fewest possible moves is worked out exactly (Gaussian elimination over GF(2), then a search for the shortest of the equivalent solutions) and shown while you play. Tests check it against trying every combination on small boards.
  - Hint marks a tile from a shortest solution of the board as it is now. Reset board puts the board back as dealt; moves already made still count. Tapping a tile twice undoes it.
  - Tap the tiles, or use the arrow keys and Enter. Tiles stay dark until you press Start, so the board can't be planned ahead.
  - Every move is in the log with the tiles still lit, along with hints, resets and the dealt board. The summary shows moves, the fewest possible, extra moves, hints and resets.
  - Scored at 20 points per tile for solving, plus up to 30 per tile scaled by fewest ÷ your moves, minus 5 per tile for each hint, × a difficulty multiplier (square ×1.2, medium ×1.15, hard ×1.3).
  - Win animation when the last tile goes dark: the board glows green and light sweeps across the tiles. Tiles flip as they change. Like every animation, these are reduced when "reduce motion" is on.

## [1.9.0] - 2026-12-01

### Added
- **Go / No-Go** (Speed): tap fast when the target appears, and hold back for everything else. Trains impulse control.
  - Two item sets: colors (tap the green circle, hold back on the red one) or shapes (tap the star, hold back on circles, squares, triangles and diamonds, all the same color).
  - 20, 40 or 60 trials, with 70% or 80% of them targets. More targets build a stronger habit to tap, so holding back gets harder. The first item is always a target, and there are never 4 non-targets in a row.
  - Each item stays up for 1, 0.8 or 0.6 seconds. The blank gap before each one lasts a random 0.5 to 1.1 seconds, so the next item can't be timed. Taps in the gap are counted as "too early" but don't score.
  - Tap anywhere on the board, or press Space or J. The board says "Hit", "Held back", "Should have held back", "Missed it" or "Too early", and a strip under it fills in with each trial's result.
  - Every trial is in the log with its reaction time. The summary shows how often you held back and how often you hit the target, plus mean and median reaction time from the shared reaction-time stats.
  - Scored at 30 per hit, a speed bonus or penalty against a 500 ms median, 50 per hold, −50 per false alarm and −10 per miss, × a difficulty multiplier (80% targets ×1.15, shapes ×1.1, fast ×1.2 or slow ×0.9). Never tapping or always tapping both score poorly.
  - Win animation at the end: the board glows green and light sweeps along the results strip. Like every animation, it is reduced when "reduce motion" is on.

## [1.8.0] - 2026-12-01

### Added
- **Sequence Recall** (Memory): watch a sequence, then repeat it. Each time you get it right, the next one is an item longer.
  - Play with squares lighting up on a 3×3 or 4×4 grid (tap them back), or with digits shown one at a time (type them on the keypad or the keyboard).
  - Repeat forward, or backward from last to first. Start at 2 to 5 items; sequences grow up to 15. Playback is slow, normal or fast (1, 0.8 or 0.6 seconds per item). The same item never shows twice in a row.
  - Each item is checked as soon as you enter it. A mistake costs a life (1 to 3) and gives you a new sequence of the same length. The board marks the square you should have tapped, or shows the digits you should have typed.
  - Built for phones: large tap targets that react on touch, a phone-style keypad, and no horizontal scrolling at 390 px.
  - Every attempt is in the log once it is over, with the sequence, what you entered and how long you took. The start of an attempt logs only its length, so the log on screen never shows the sequence early. The summary shows your best span, sequences recalled, mistakes and time per item.
  - Scored at 10 points per item of every sequence you recall, plus a head start for the shorter lengths you skipped by starting higher, × a difficulty multiplier (backward ×1.3, 4×4 grid ×1.1, 1 life ×1.2 or 3 lives ×0.85, fast ×1.15 or slow ×0.9).
  - Win animation at the end: the board glows green and light sweeps across the squares or the keypad. Like every animation, it is reduced when "reduce motion" is on.

## [1.7.0] - 2026-12-01

### Added
- **N-Back** (Memory): press Match when the item on screen is the same as the one N steps back.
  - Items are squares lighting up on a 3×3 grid, or letters. A new item appears every 3, 2.5 or 2 seconds (slow, normal or fast pace) and stays visible for half a second.
  - A round has 2, 3, 5 or 8 blocks. Each block has 20 + N items, and exactly 6 of them are matches. The other items never match by accident.
  - Start at 1-back to 6-back. In adaptive mode (on by default) N goes up after a block with 2 or fewer errors and down after one with 6 or more, between 1 and 9. A short break before each block shows the new N and whether it went up or down. With adaptive mode off, N stays the same.
  - Press Match with the on-screen button, Space, M or J. Only the first press on an item counts. The board shows "Match!", "Not a match" or "Missed a match" after each result.
  - Every item is in the log once it is over, along with each block's result and the level change. The start of a block lists only how many items and matches it has, so the log on screen never gives the answers away. The summary shows hits, misses, false alarms, accuracy, average reaction time, and the highest and average N.
  - Scored at 20 × N points per match caught, minus 20 × N per false alarm, so harder levels are worth more and pressing on every item never pays. Fast pace multiplies the score by 1.2, slow by 0.9.
  - Win animation at the end: the stage glows green and light sweeps across the grid. Like every animation, it is reduced when "reduce motion" is on.

## [1.6.0] - 2026-12-01

### Added
- **Anagram Rush** (Language): unscramble as many words as you can before time runs out. It is the first game in the Language category.
  - Rounds last 60, 90, 120 or 180 seconds. The first word has 4, 5 or 6 letters, and words get one letter longer after every 3 you solve, up to 8.
  - About 1,600 common English words ship inside the game's own lazily loaded file (about 6 kB compressed), so the rest of the site does not get bigger. Any word from the list made of the same letters counts, so STOP, POTS, TOPS and SPOT are all right for the same tiles.
  - Tap the tiles or type the letters; a full word is checked straight away. Backspace removes a letter, Esc clears, Space reshuffles the tiles, 1 gives a hint and 2 skips.
  - A hint reveals the next letter of the word and locks it in place. A skipped word shows its answer.
  - Every word is in the log: the scrambled letters, wrong tries, hints, and the answer with its time. The summary shows words solved and skipped, hints, the longest word, average time per word and words per minute.
  - Scored on solved words by length (4 letters 40, 5 → 60, 6 → 90, 7 → 130, 8 → 180), minus 10 per hint, scaled to a 60 s round so rounds of any length compare fairly. Skips and wrong tries cost only time.
  - Win animation when time is up: the word area glows green and light sweeps across the tiles. The clock pulses red in the last 10 seconds. Like every animation, these are reduced when "reduce motion" is on.

## [1.5.0] - 2026-12-01

### Added
- **Mental Rotation** (Spatial): two block shapes are shown side by side, and you say whether the right one is the left one turned, or its mirror image. It is the first game in the Spatial category.
  - 12, 20 or 32 trials, 5 to 8 squares per shape, and turns of right angles only (90°, 180°, 270°) or any angle in 30° steps. Exactly half the pairs are mirror images, in random order.
  - Shapes are drawn as SVG in code. Each one is a new random shape with no mirror symmetry, so "turned" and "mirrored" never look the same.
  - Answer with the on-screen buttons, the arrow keys (← same, → mirror) or 1 and 2.
  - Every answer is in the log, with the turn angle and time. The summary shows accuracy, average time, and the extra time each 90° of turn costs you.
  - Scored on correct answers, a speed bonus or penalty against a 2.5 s average, and a penalty for wrong answers that equals a correct answer so guessing does not pay, × a difficulty multiplier for shape size and angles.
  - Win animation at the end: the stage glows green and light sweeps across the answer buttons. Like every animation, it is reduced when "reduce motion" is on.

## [1.4.0] - 2026-12-01

### Added
- **Quick Math** (Math): solve as many arithmetic problems as you can before the clock runs out. It is the first game in the Math category.
  - Modes: addition, subtraction, multiplication, division, mixed, and missing number (`7 × ? = 42`). Rounds last 30, 60, 90 or 120 seconds, and you can start at level 1 to 5.
  - Problems get one level harder after every 4 correct answers, up to level 10. Answers are always whole numbers and never negative.
  - On-screen keypad, or the keyboard (digits, Backspace, Enter). A right answer is taken as soon as it is typed; press Enter to submit a different one.
  - Every answer is in the log, with its time and level, plus level-ups. The summary shows correct answers per minute, accuracy, average time and best streak.
  - Scored on correct answers weighted by level, a bonus for every 5 in a row, and a penalty for wrong answers. The total is scaled to a 60 s round so rounds of any length compare fairly, then multiplied by a mode multiplier.
  - Win animation when time is up: the problem area glows green and light sweeps across the keypad. The clock pulses red in the last 10 seconds. Like every animation, these are reduced when "reduce motion" is on.

## [1.3.0] - 2026-12-01

### Added
- **Color–Word Clash** (Speed): a color word is shown in a different ink, and you tap the ink color, not the word (a Stroop test).
  - 12 to 48 trials, 3 to 6 colors, and word and ink differing on 50% or 75% of trials. Number keys 1–6 pick the answers.
  - Reaction time for every answer in the log; correct answers, accuracy, average reaction time, and the extra time taken on mismatched trials (interference) in the summary.
  - Scored on correct answers, speed against a 1 s average, how little the mismatches slow you down, and wrong answers, with a difficulty multiplier.
  - Win animation: the word area glows green and a wave of light passes over the answer buttons. Like every animation, it is reduced when "reduce motion" is on.

## [1.2.0] - 2026-12-01

### Added
- Win animation in every game: a wave of green light sweeps diagonally across the board when you win.
  - **Schulte Table**: every cell then stays bright green, so the solved grid is easy to see. Before, nothing happened and found cells stayed dimmed.
  - **Minesweeper**: the wave follows the last cells opening, alongside the existing glow around the board.
  - **Concentration**: the cards lift in a diagonal wave, with a light passing over each one.

### Fixed
- **Concentration**: matched cards disappeared instead of staying face-up, so the board emptied as you found pairs (present since 1.0.0).
- With "reduce motion" turned on, delayed transitions now also happen instantly.

## [1.1.0] - 2026-12-01

### Added
- **Schulte Table** (Attention): find numbers, letters or an alternating 1-A-2-B sequence in order on a 3×3 to 7×7 grid.
  - Optional reshuffle after every hit, and optional dimming of cells already found.
  - Reaction time for every hit in the log; mean and slowest target in the summary.
  - Scored on cells found, speed against a 1.2 s per cell par, and wrong taps, with a difficulty multiplier.

### Performance
- Code splitting: the game page, the Logs page and each game's board are loaded on demand. The app's own startup JavaScript drops from 309 kB to 27 kB.
- React and other libraries are in a separate, long-cached vendor file, so most updates don't make returning visitors download them again.
- A game's code is prefetched when you hover or focus its card, so games still open instantly.
- If part of the app fails to load (offline, or a tab left open across an update), a message offers a reload instead of a blank page.

### Security
- Strict Content-Security-Policy on the hosted site (same-origin only, no inline scripts, no framing), plus HSTS, Cross-Origin-Opener/Resource-Policy and Permissions-Policy headers.
- GitHub Actions pinned to commit SHAs, and checkouts no longer keep the GitHub token on disk.

### Dependencies
- React 19, React Router 7, and updated dev tooling and GitHub Actions.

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

[1.33.0]: https://github.com/bcExpt1123/braingame/compare/v1.32.0...v1.33.0
[1.32.0]: https://github.com/bcExpt1123/braingame/compare/v1.31.0...v1.32.0
[1.31.0]: https://github.com/bcExpt1123/braingame/compare/v1.30.0...v1.31.0
[1.30.0]: https://github.com/bcExpt1123/braingame/compare/v1.29.0...v1.30.0
[1.29.0]: https://github.com/bcExpt1123/braingame/compare/v1.28.0...v1.29.0
[1.28.0]: https://github.com/bcExpt1123/braingame/compare/v1.27.0...v1.28.0
[1.27.0]: https://github.com/bcExpt1123/braingame/compare/v1.26.0...v1.27.0
[1.26.0]: https://github.com/bcExpt1123/braingame/compare/v1.25.0...v1.26.0
[1.25.0]: https://github.com/bcExpt1123/braingame/compare/v1.24.0...v1.25.0
[1.24.0]: https://github.com/bcExpt1123/braingame/compare/v1.23.0...v1.24.0
[1.23.0]: https://github.com/bcExpt1123/braingame/compare/v1.22.0...v1.23.0
[1.22.0]: https://github.com/bcExpt1123/braingame/compare/v1.21.0...v1.22.0
[1.21.0]: https://github.com/bcExpt1123/braingame/compare/v1.20.0...v1.21.0
[1.20.0]: https://github.com/bcExpt1123/braingame/compare/v1.19.0...v1.20.0
[1.19.0]: https://github.com/bcExpt1123/braingame/compare/v1.18.0...v1.19.0
[1.18.0]: https://github.com/bcExpt1123/braingame/compare/v1.17.0...v1.18.0
[1.17.0]: https://github.com/bcExpt1123/braingame/compare/v1.16.0...v1.17.0
[1.16.0]: https://github.com/bcExpt1123/braingame/compare/v1.15.0...v1.16.0
[1.15.0]: https://github.com/bcExpt1123/braingame/compare/v1.14.0...v1.15.0
[1.14.0]: https://github.com/bcExpt1123/braingame/compare/v1.13.0...v1.14.0
[1.13.0]: https://github.com/bcExpt1123/braingame/compare/v1.12.2...v1.13.0
[1.12.2]: https://github.com/bcExpt1123/braingame/compare/v1.12.1...v1.12.2
[1.12.1]: https://github.com/bcExpt1123/braingame/compare/v1.12.0...v1.12.1
[1.12.0]: https://github.com/bcExpt1123/braingame/compare/v1.11.0...v1.12.0
[1.11.0]: https://github.com/bcExpt1123/braingame/compare/v1.10.0...v1.11.0
[1.10.0]: https://github.com/bcExpt1123/braingame/compare/v1.9.0...v1.10.0
[1.9.0]: https://github.com/bcExpt1123/braingame/compare/v1.8.0...v1.9.0
[1.8.0]: https://github.com/bcExpt1123/braingame/compare/v1.7.0...v1.8.0
[1.7.0]: https://github.com/bcExpt1123/braingame/compare/v1.6.0...v1.7.0
[1.6.0]: https://github.com/bcExpt1123/braingame/compare/v1.5.0...v1.6.0
[1.5.0]: https://github.com/bcExpt1123/braingame/compare/v1.4.0...v1.5.0
[1.4.0]: https://github.com/bcExpt1123/braingame/compare/v1.3.0...v1.4.0
[1.3.0]: https://github.com/bcExpt1123/braingame/compare/v1.2.0...v1.3.0
[1.2.0]: https://github.com/bcExpt1123/braingame/compare/v1.1.0...v1.2.0
[1.1.0]: https://github.com/bcExpt1123/braingame/compare/v1.0.0...v1.1.0
[1.0.0]: https://github.com/bcExpt1123/braingame/releases/tag/v1.0.0
