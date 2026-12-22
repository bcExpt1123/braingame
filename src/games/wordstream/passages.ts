/**
 * Our own short passages for Word Stream, by difficulty. Paragraphs are separated by a blank line.
 * In every question the first option is the right one; options are shuffled when a game is dealt.
 *
 * easy: about 80 words of everyday language, medium: about 120 words, hard: about 160 words of
 * explanation with longer words and sentences.
 */
export type Difficulty = 'easy' | 'medium' | 'hard';
export const DIFFICULTIES: Difficulty[] = ['easy', 'medium', 'hard'];

export interface Question {
  q: string;
  options: string[];
}

export interface Passage {
  id: string;
  difficulty: Difficulty;
  title: string;
  text: string;
  questions: Question[];
}

export const PASSAGES: Passage[] = [
  // ---------- easy ----------
  {
    id: 'red-mitten',
    difficulty: 'easy',
    title: 'The Red Mitten',
    text: `Ana lost one red mitten on the way home from the park. Her hand was cold all evening, and she was sad because her aunt had knitted the pair.

The next morning she walked the same path again. On top of a fence post she saw a small red shape. Someone had found the mitten and put it up high, where it would stay dry and easy to spot.

Ana tied a thank-you note to the post with a piece of yarn.`,
    questions: [
      { q: 'Who had made Ana’s mittens?', options: ['Her aunt', 'Her grandmother', 'Ana herself', 'A shop in the park'] },
      { q: 'Where did Ana find the lost mitten?', options: ['On top of a fence post', 'Under a park bench', 'In a puddle by the path', 'At the lost-and-found box'] },
      { q: 'What did Ana leave behind?', options: ['A thank-you note', 'The other mitten', 'A drawing of the park', 'Some sweets'] },
    ],
  },
  {
    id: 'apple-stall',
    difficulty: 'easy',
    title: 'The Apple Stall',
    text: `On Saturdays, Ben helps his grandfather sell apples at the town market. They set up the stall before the sun is fully up, and Ben stacks the green apples on the left and the red ones on the right.

This week a cold wind kept many people at home. Ben made a sign that said "Warm cider here" and his grandfather heated a pot on a small stove. By noon every apple was gone, and the cider too.`,
    questions: [
      { q: 'Where did Ben put the red apples?', options: ['On the right', 'On the left', 'In the middle', 'In baskets under the stall'] },
      { q: 'Why were there fewer people at the market?', options: ['A cold wind', 'Heavy rain', 'A holiday in the next town', 'The market opened late'] },
      { q: 'What did Ben’s sign offer?', options: ['Warm cider', 'Free apples', 'Apple pie', 'Hot soup'] },
    ],
  },
  {
    id: 'puppy-shoe',
    difficulty: 'easy',
    title: 'Biscuit and the Shoe',
    text: `The new puppy was called Biscuit, and on his first night he chewed one of Dad’s brown shoes. Everyone expected Dad to be angry. Instead he looked at the shoe for a long time and then laughed.

"These were too tight anyway," he said. He gave the shoe to Biscuit to keep. From then on the puppy carried it from room to room, slept with his head on it, and left every other shoe in the house alone.`,
    questions: [
      { q: 'What did Biscuit chew on his first night?', options: ['One of Dad’s shoes', 'A chair leg', 'A slipper', 'His new bed'] },
      { q: 'How did Dad react?', options: ['He laughed', 'He shouted', 'He put Biscuit outside', 'He bought new shoes at once'] },
      { q: 'What happened after Biscuit got to keep the shoe?', options: ['He left the other shoes alone', 'He chewed the second shoe', 'He hid it in the garden', 'He lost interest in it'] },
    ],
  },
  {
    id: 'indoor-picnic',
    difficulty: 'easy',
    title: 'The Indoor Picnic',
    text: `The family had planned a picnic by the lake, but it rained from the moment they woke up. Lily was ready to cry.

Her mother spread the checked blanket on the living room floor. Her father carried in the basket with the sandwiches, the grapes and the lemon cake. They put a green plant in the corner to stand in for a tree and played birdsong from a phone.

Lily said it was the best picnic ever, because there were no ants.`,
    questions: [
      { q: 'Why did the picnic move indoors?', options: ['It rained all day', 'The lake was closed', 'The car would not start', 'It was too windy'] },
      { q: 'What stood in for a tree?', options: ['A green plant', 'A tall lamp', 'A coat stand', 'A painting of a tree'] },
      { q: 'Why did Lily like the indoor picnic best?', options: ['There were no ants', 'There was more cake', 'She could watch television', 'Her friends came too'] },
    ],
  },
  {
    id: 'kite-tree',
    difficulty: 'easy',
    title: 'The Kite in the Oak',
    text: `Sam’s new yellow kite flew higher than any kite on the hill. Then the wind dropped all at once, and the kite came down into the top of an old oak tree.

Sam pulled the string gently, but the kite would not move. A woman walking her dog stopped to help. She did not climb the tree. She told Sam to wait for the wind to come back. Ten minutes later a strong gust lifted the kite free, and it sailed up again.`,
    questions: [
      { q: 'What color was Sam’s kite?', options: ['Yellow', 'Red', 'Blue', 'Green'] },
      { q: 'Why did the kite fall?', options: ['The wind dropped', 'The string broke', 'A bird hit it', 'Sam let go of the string'] },
      { q: 'How did the kite come out of the tree?', options: ['A gust of wind lifted it', 'The woman climbed up for it', 'Sam pulled it hard', 'The dog shook the branches'] },
    ],
  },

  // ---------- medium ----------
  {
    id: 'harbor-light',
    difficulty: 'medium',
    title: 'The Harbor Light',
    text: `For thirty years the light at the end of the harbor wall was switched on by hand. Every evening Petra climbed the ninety steps of the tower, wound the clockwork that turned the lens, and wrote the weather in a thick logbook.

When the town replaced the clockwork with an electric motor, people expected her to retire. She kept climbing anyway. The motor could turn the lens, she said, but it could not notice a cracked pane, a nest in the vent or a fishing boat coming in too fast.

The new logbook still has her handwriting in it. The last entry from her first electric winter reads: calm sea, motor fine, swallow nest moved to the shed.`,
    questions: [
      { q: 'What did Petra wind every evening before the change?', options: ['The clockwork that turned the lens', 'The harbor bell', 'A clock in the town hall', 'The chain of the harbor gate'] },
      { q: 'Why did she keep climbing the tower after the motor came?', options: ['To notice problems a motor could not', 'She did not trust electricity', 'The motor had to be started by hand', 'It was her only exercise'] },
      { q: 'What did she move to the shed?', options: ['A swallow nest', 'The old clockwork', 'The logbook', 'A cracked pane'] },
    ],
  },
  {
    id: 'early-bakery',
    difficulty: 'medium',
    title: 'Bread Before Dawn',
    text: `Omar starts work at three in the morning, when the street outside his bakery is silent except for the hum of the fridges. The dough he mixed the afternoon before has risen slowly in the cool back room, which gives the bread its deep flavor.

By five the first loaves are in the oven. He knocks on the bottom of each one when it comes out; a hollow sound means it is baked through. At six the delivery van arrives for the café orders.

The best moment, Omar says, comes just before he opens the door at seven. The shop smells of crust and warm seeds, and nothing has gone wrong yet.`,
    questions: [
      { q: 'When was the dough mixed?', options: ['The afternoon before', 'At three in the morning', 'At five, just before baking', 'A week in advance'] },
      { q: 'How does Omar check that a loaf is baked?', options: ['He knocks on the bottom for a hollow sound', 'He weighs it', 'He cuts a slice from the end', 'He uses a thermometer'] },
      { q: 'What is Omar’s favorite moment?', options: ['Just before he opens at seven', 'When the van arrives', 'When the first loaves go in', 'When he goes home at noon'] },
    ],
  },
  {
    id: 'repair-evening',
    difficulty: 'medium',
    title: 'The Repair Evening',
    text: `Once a month the library basement turns into a repair room. Volunteers bring screwdrivers, sewing kits and soldering irons, and anyone may bring something broken: a lamp, a jacket with a torn pocket, a radio that only hisses.

The rule is that the owner stays and helps. Nobody simply drops off a toaster and leaves. A retired engineer might hold the light while a teenager learns to replace a fuse, and the next month that teenager could be the one teaching.

Last spring the group counted what they had saved from the bin. In one year it came to more than four hundred objects, from bicycles to a wooden rocking horse.`,
    questions: [
      { q: 'Where is the repair room held?', options: ['In the library basement', 'In a school hall', 'In a bicycle shop', 'In the town square'] },
      { q: 'What is the rule for people who bring something broken?', options: ['They stay and help fix it', 'They pay a small fee', 'They may bring only one item', 'They leave it for a week'] },
      { q: 'About how many objects were saved in a year?', options: ['More than four hundred', 'About forty', 'Nearly a hundred', 'Over two thousand'] },
    ],
  },
  {
    id: 'turtle-beach',
    difficulty: 'medium',
    title: 'The Turtle Watch',
    text: `On the island’s southern beach, sea turtles come ashore at night to lay their eggs in the sand. Each summer, volunteers walk the beach after dark with red flashlights, because white light can confuse the turtles and draw them away from the sea.

When a nest is found, the volunteers mark it with a ring of small flags so that nobody steps on it. About two months later the hatchlings dig their way out, usually on a cool night. They head for the brightest horizon, which on a dark beach is the moonlit water.

That is why the hotels behind the beach now dim their lights during the hatching weeks.`,
    questions: [
      { q: 'Why do the volunteers use red flashlights?', options: ['White light can confuse the turtles', 'Red light reaches farther', 'Red batteries last longer', 'It keeps insects away'] },
      { q: 'How are the nests protected?', options: ['With a ring of small flags', 'With wire cages', 'By moving the eggs indoors', 'By closing the beach all summer'] },
      { q: 'Why do the hotels dim their lights?', options: ['So hatchlings head for the moonlit water', 'To save electricity in summer', 'Because guests asked for darker nights', 'To make the stars easier to see'] },
    ],
  },
  {
    id: 'chess-club',
    difficulty: 'medium',
    title: 'The Thursday Chess Club',
    text: `The chess club meets on Thursdays in the back room of a café, and its youngest member is nine. Her name is Ines, and for the first month she lost every game.

Instead of giving up, she began writing down her moves on a paper score sheet. At home she replayed the games and marked the moment each one had turned against her. Most often it was the same mistake: moving her queen out too early, where it could be chased around the board.

By winter she was winning about half her games. The older players started bringing their own score sheets, and now the café keeps a stack of them next to the sugar.`,
    questions: [
      { q: 'How old is the youngest member?', options: ['Nine', 'Seven', 'Twelve', 'Fifteen'] },
      { q: 'What mistake did Ines find she made most often?', options: ['Moving her queen out too early', 'Leaving her king in the center', 'Playing too slowly', 'Forgetting how knights move'] },
      { q: 'What does the café now keep next to the sugar?', options: ['A stack of score sheets', 'A spare chess set', 'A list of club members', 'A timer for games'] },
    ],
  },

  // ---------- hard ----------
  {
    id: 'glacier-flow',
    difficulty: 'hard',
    title: 'How Glaciers Move',
    text: `A glacier looks perfectly still, yet it is always moving downhill. It travels in two main ways. Deep inside, under the enormous weight of the ice above, the ice crystals slowly deform, so the whole mass creeps like extremely stiff syrup. At the base, meltwater can collect between the ice and the rock and act as a lubricant, letting the glacier slide.

The surface ice is colder and more brittle. Where the glacier flows over a bump or around a bend, the surface cannot stretch fast enough and splits open into deep cracks called crevasses.

Most glaciers advance somewhere between a few centimeters and a few meters per day. Occasionally one surges, moving many times faster for months before slowing down again. As it moves, a glacier grinds the rock beneath it into fine powder, which gives meltwater streams their milky color.`,
    questions: [
      { q: 'What lets a glacier slide at its base?', options: ['Meltwater between the ice and the rock', 'Loose gravel acting like wheels', 'Wind pushing on the surface', 'Heat from the sun on the ice'] },
      { q: 'Why do crevasses form?', options: ['Brittle surface ice cannot stretch fast enough', 'Warm rain melts holes in the ice', 'Earthquakes crack the glacier', 'The base freezes to the rock'] },
      { q: 'What gives meltwater streams their milky color?', options: ['Rock ground into fine powder', 'Air bubbles from melting ice', 'Tiny algae in the water', 'Salt washed out of the ice'] },
    ],
  },
  {
    id: 'bee-dance',
    difficulty: 'hard',
    title: 'The Language of Bees',
    text: `When a honeybee finds a rich patch of flowers, she returns to the hive and tells her sisters where it is, without any words. On the vertical wall of the comb she performs a waggle dance: she runs forward in a straight line while shaking her body, then circles back and repeats the run.

The direction of the straight run carries the message. Its angle away from straight up on the comb matches the angle between the sun and the flowers out in the field. The length of the waggle run tells the distance: the longer the bee waggles, the farther the bees must fly.

For flowers very close to the hive, bees perform a simpler circling dance that only says the food is nearby. The dancing bee also carries the scent of the flowers on her body, which helps the others recognize the right blossoms when they arrive.`,
    questions: [
      { q: 'What does the angle of the waggle run show?', options: ['The direction of the flowers relative to the sun', 'How much nectar the flowers hold', 'The time of day to fly out', 'How many bees should go'] },
      { q: 'What does a longer waggle run mean?', options: ['The flowers are farther away', 'The flowers are sweeter', 'The flowers are in shade', 'The flight is uphill'] },
      { q: 'How do the other bees recognize the right blossoms?', options: ['By the scent on the dancer’s body', 'By the color of the dance', 'By following the dancer all the way', 'By sound signals at the flowers'] },
    ],
  },
  {
    id: 'bridge-joints',
    difficulty: 'hard',
    title: 'Why Bridges Have Teeth',
    text: `Drive across a long bridge and you may feel a soft double thump as the wheels cross a strip of interlocking metal teeth. That strip is an expansion joint, and without it the bridge would slowly tear itself apart.

Steel and concrete grow slightly when they warm up and shrink when they cool. Over a span of several hundred meters, the difference between a frosty winter night and a blazing summer afternoon can add up to tens of centimeters. If the ends of the bridge were fixed rigidly, that movement would build enormous stresses, buckling the deck in the heat or cracking it in the cold.

The comb-shaped teeth let the gap between two sections open and close while keeping the road surface continuous for tires. Beneath the deck, bearings allow the structure to slide a little on its supports instead of pushing against them.`,
    questions: [
      { q: 'What is the strip of metal teeth called?', options: ['An expansion joint', 'A speed bump', 'A support bearing', 'A drainage grate'] },
      { q: 'Why do long bridges need it?', options: ['The materials grow and shrink with temperature', 'It slows traffic down', 'It drains rainwater from the road', 'It holds the bridge cables in place'] },
      { q: 'What do the bearings beneath the deck do?', options: ['Let the structure slide a little on its supports', 'Keep the deck warm in winter', 'Measure the weight of the traffic', 'Lock the sections tightly together'] },
    ],
  },
  {
    id: 'sea-clocks',
    difficulty: 'hard',
    title: 'Clocks for the Open Sea',
    text: `For centuries, sailors could measure how far north or south they were by the height of the sun at noon, but finding how far east or west they had traveled was much harder. The answer turned out to be a question of time.

The Earth turns through fifteen degrees every hour. If a navigator knew the exact time at the home port at the very moment it was local noon on the ship, the difference in hours would give the distance east or west. That required a clock that kept accurate time for months at sea.

Pendulum clocks, excellent on land, were useless on a rolling deck, and ordinary springs ran fast or slow as the temperature changed. During the eighteenth century, clockmakers finally built spring-driven marine timekeepers that corrected for heat and cold, and ships began carrying them as standard equipment.`,
    questions: [
      { q: 'How far does the Earth turn every hour?', options: ['Fifteen degrees', 'Ten degrees', 'Thirty degrees', 'One degree'] },
      { q: 'Why were pendulum clocks useless at sea?', options: ['The deck was always rolling', 'Salt air rusted them at once', 'They were too heavy to carry', 'They could not be wound at sea'] },
      { q: 'What did the successful marine timekeepers correct for?', options: ['Changes in temperature', 'The saltiness of the sea', 'The speed of the ship', 'The length of the day'] },
    ],
  },
  {
    id: 'owl-hearing',
    difficulty: 'hard',
    title: 'Hunting by Ear',
    text: `Some owls can catch a mouse in complete darkness, guided almost entirely by sound. The flat, rounded face of an owl is not just for show. Its stiff feathers form a dish that gathers faint noises and funnels them toward the ears, much as a cupped hand behind your ear helps you hear.

In several species the two ear openings sit at slightly different heights on the head. A rustle from below reaches one ear a little louder and a fraction sooner than the other. By comparing the two signals, the owl's brain can locate a sound both left and right and up and down, and it turns its head until the sound is centered.

The owl's own flight is remarkably quiet. Soft, fringed edges on its wing feathers break up the rush of air, so the bird can listen while it glides and the mouse cannot hear it coming.`,
    questions: [
      { q: 'What does the owl’s flat face do?', options: ['Gathers sounds toward the ears', 'Helps it see in the dark', 'Keeps its head warm', 'Makes it look larger to rivals'] },
      { q: 'Why does it help that the ears sit at different heights?', options: ['The owl can tell up from down by sound', 'The owl can hear higher notes', 'It protects the ears from wind', 'It lets the owl sleep with one ear open'] },
      { q: 'What makes the owl’s flight quiet?', options: ['Soft, fringed feather edges', 'Very slow wing beats only', 'Flying close to the ground', 'Hollow bones'] },
    ],
  },
];

export const passagesFor = (difficulty: Difficulty) => PASSAGES.filter((p) => p.difficulty === difficulty);

/** The words of each paragraph, in order. */
export const paragraphsOf = (text: string) =>
  text
    .split(/\n\s*\n/)
    .map((p) => p.split(/\s+/).filter(Boolean))
    .filter((p) => p.length > 0);

export const wordCount = (text: string) => paragraphsOf(text).reduce((s, p) => s + p.length, 0);
