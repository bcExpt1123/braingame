/**
 * Our own short passages for Reading Pacer. Paragraphs are separated by a blank line.
 * In every question the first option is the right one; options are shuffled when a game is dealt.
 *
 * short: about 100 words, medium: about 180, long: about 280.
 */
export type PassageLength = 'short' | 'medium' | 'long';
export const PASSAGE_LENGTHS: PassageLength[] = ['short', 'medium', 'long'];

export interface Question {
  q: string;
  options: string[];
}

export interface Passage {
  id: string;
  length: PassageLength;
  title: string;
  text: string;
  questions: Question[];
}

export const PASSAGES: Passage[] = [
  // ---------- short ----------
  {
    id: 'garden-key',
    length: 'short',
    title: 'The Garden Key',
    text: `Every morning, Mira watered the small garden behind her building. The gate was locked, and the only key hung on a blue string inside the hallway.

One Tuesday the string was empty. Mira asked the neighbors, but nobody had seen the key. She decided to climb the low wall instead, holding her watering can above her head.

On the other side she found her upstairs neighbor, Mr. Osei, already kneeling between the tomato plants. He had taken the key at dawn because the radio warned of a hot afternoon. He laughed, handed her a trowel and said the beans were next.`,
    questions: [
      { q: 'Where was the garden key usually kept?', options: ['On a blue string in the hallway', 'Under a flower pot by the gate', 'In Mira’s coat pocket', 'With the building manager'] },
      { q: 'How did Mira get into the garden that day?', options: ['She climbed the low wall', 'She found a spare key', 'A neighbor let her through the gate', 'She waited until the afternoon'] },
      { q: 'Why had Mr. Osei taken the key early?', options: ['A hot afternoon was forecast', 'He wanted to pick tomatoes to sell', 'He had lost his own key', 'The gate needed repairs'] },
    ],
  },
  {
    id: 'night-bus',
    length: 'short',
    title: 'The Last Bus',
    text: `Tomas missed the last train home by two minutes. The station was nearly empty, and the screen said the next train would leave at half past five in the morning.

Outside, a single night bus waited with its engine humming. The driver told him it would take an hour longer than the train, with stops in every village along the river.

Tomas took a seat at the back. He watched sleeping houses slide past and counted eleven bridges. When he finally stepped off near his street, the bakery on the corner was already lit, and he bought the first warm roll of the day.`,
    questions: [
      { q: 'Why did Tomas take the bus?', options: ['He had missed the last train', 'The trains were on strike', 'The bus was cheaper', 'He wanted to see the river'] },
      { q: 'How much longer was the bus trip than the train?', options: ['About an hour', 'About ten minutes', 'Twice as long', 'Three hours'] },
      { q: 'What did Tomas count on the way?', options: ['Bridges', 'Villages', 'Other passengers', 'Lit windows'] },
    ],
  },
  {
    id: 'paper-boat',
    length: 'short',
    title: 'Paper Boats',
    text: `After the storm, the street gutter turned into a fast little river. Lena and her brother folded boats from an old calendar, one page for each month.

They set the boats down by the mailbox and ran beside them. March sank almost at once. July spun in circles and got stuck on a leaf. October, folded from thicker paper, raced all the way to the drain at the end of the block.

Their mother called them in for dinner. Lena kept the unused pages in a drawer, waiting for the next heavy rain, and wrote “use thick paper” on the top one.`,
    questions: [
      { q: 'What did the children fold their boats from?', options: ['An old calendar', 'Newspaper', 'Their school notebooks', 'Paper bags'] },
      { q: 'Which boat went the farthest?', options: ['October', 'March', 'July', 'December'] },
      { q: 'What note did Lena write on the unused pages?', options: ['Use thick paper', 'Wait for rain', 'Fold them smaller', 'October wins'] },
    ],
  },
  {
    id: 'lost-glove',
    length: 'short',
    title: 'One Red Glove',
    text: `On her walk to work, Dana noticed a red wool glove hanging on a fence post. Someone had found it on the ground and put it up high, where its owner might see it.

For three days it stayed there. Each morning Dana checked, and each morning it was still waiting. On the fourth day it was gone, and in its place was a small paper note tied with string.

The note said, “Thank you to whoever saved my glove. My grandmother knitted it.” Below the words was a simple drawing of two red gloves holding hands.`,
    questions: [
      { q: 'Where did Dana see the glove?', options: ['On a fence post', 'On a park bench', 'At a bus stop', 'On the ground by a shop'] },
      { q: 'How long did the glove stay there?', options: ['Three days', 'One night', 'A whole week', 'Two weeks'] },
      { q: 'Who had made the glove?', options: ['The owner’s grandmother', 'Dana', 'A local shop', 'The owner’s mother'] },
    ],
  },

  // ---------- medium ----------
  {
    id: 'clock-tower',
    length: 'medium',
    title: 'The Slow Clock',
    text: `The clock on the town hall had been running slow for as long as anyone could remember. By evening it was usually seven minutes behind, and people had learned to add the minutes in their heads. Visitors missed buses; locals never did.

When the council finally hired a repairer, she climbed the narrow stairs with a bag of tools and a flask of tea. Inside the tower she found the problem in an afternoon. A pigeon had built a nest against the pendulum box, and the extra weight made the pendulum swing a little wider and a little slower.

She moved the nest to a wooden shelf she built on the outside wall, cleaned the gears and set the hands to the right time. The next morning the clock was perfect.

The town was confused for a week. People arrived early everywhere, stood outside closed shops, and complained in the square. Then they got used to it. The pigeons, now living on their new shelf, became so popular that the bakery began selling biscuits shaped like them.`,
    questions: [
      { q: 'How far behind was the clock by evening?', options: ['About seven minutes', 'About two minutes', 'Half an hour', 'A whole hour'] },
      { q: 'What was making the clock slow?', options: ['A pigeon’s nest against the pendulum box', 'Rust in the gears', 'A broken spring', 'Cold weather in the tower'] },
      { q: 'What happened after the clock was fixed?', options: ['People arrived early for a week', 'The pigeons left the town', 'The clock stopped again', 'The bakery closed'] },
    ],
  },
  {
    id: 'seed-library',
    length: 'medium',
    title: 'The Seed Library',
    text: `The library on Elm Road lends more than books. In a wooden cabinet near the door there are dozens of small drawers, each one labeled with the name of a plant: beans, sunflowers, lettuce, poppies, squash.

Anyone with a library card can take three packets of seeds a month. There is no fee and no due date. The only request is written on a card above the cabinet: if your plants do well, let a few of them go to seed at the end of summer and bring some back.

The idea came from a retired teacher named Paul, who had more seeds from his garden than he could ever plant. In the first spring he filled the drawers himself. By autumn, other gardeners were returning seeds, along with notes about what had grown well in the local soil.

Five years later the cabinet holds more than eighty kinds of plants. The most popular drawer belongs to a small yellow tomato that Paul’s neighbor grew from a single fruit she was given at a market. Nobody knows its real name, so the label simply says “Elm Road Gold.”`,
    questions: [
      { q: 'How many seed packets can a person take each month?', options: ['Three', 'One', 'Five', 'As many as they like'] },
      { q: 'Who started the seed library?', options: ['A retired teacher named Paul', 'The head librarian', 'A market seller', 'A school class'] },
      { q: 'Why is one tomato called “Elm Road Gold”?', options: ['Nobody knows its real name', 'It won a prize', 'It is sold at the library', 'Paul named it after his street'] },
    ],
  },
  {
    id: 'bridge-painters',
    length: 'medium',
    title: 'Painting the Bridge',
    text: `The old iron bridge over the river is painted green, and keeping it green is a job that never ends. A crew of six painters works on it all year. They start at the north end in spring and reach the south end about two years later. By then the north end has started to peel, so they walk back and begin again.

Each painter wears a harness clipped to a steel line, because parts of the work hang high above the water. On windy days they stay on the lower beams or work in the shed, mixing paint and cleaning brushes.

The crew leader, Ana, has done the job for nineteen years. She says the bridge is never the same twice. The morning light changes the color, and the river below is calm one day and brown and fast the next.

Ana keeps a small notebook of things she has found in the gaps between the beams: a silver ring, a child’s drawing of a whale, and a key with a tag that reads “room twelve.” She hopes one day to return the ring.`,
    questions: [
      { q: 'How long does it take the crew to paint the whole bridge?', options: ['About two years', 'One summer', 'About six months', 'Ten years'] },
      { q: 'What do the painters do on windy days?', options: ['Work on lower beams or in the shed', 'Take the day off', 'Paint faster to finish', 'Inspect the river'] },
      { q: 'Which found object does Ana hope to return?', options: ['A silver ring', 'A drawing of a whale', 'A key for room twelve', 'Her notebook'] },
    ],
  },
  {
    id: 'snow-day',
    length: 'medium',
    title: 'The Snow Day',
    text: `The snow began after midnight and did not stop until noon. By morning the cars on Birch Street were round white shapes, and the school sent a message that classes were cancelled.

Jonah and his friends spent the first hour building a fort against the wall of the corner shop. The owner, Mrs. Lind, came out with a shovel. Instead of telling them to move, she showed them how to pack snow into a bucket to make solid bricks.

By lunchtime the fort had three rooms and a window. Mrs. Lind brought out cups of hot chocolate and asked for a small favor in return. Her front step was buried, and her delivery of bread was coming at two o’clock.

The children cleared the step and a path to the road. When the delivery van arrived, it got stuck at the end of the street anyway, so they carried the bread trays to the shop one by one, laughing every time someone slipped. That evening the fort was lit with a string of small lamps from the shop window.`,
    questions: [
      { q: 'When did the snow stop?', options: ['At noon', 'At midnight', 'Early in the morning', 'In the evening'] },
      { q: 'What did Mrs. Lind teach the children?', options: ['How to make snow bricks with a bucket', 'How to ski', 'How to bake bread', 'How to drive in snow'] },
      { q: 'Why did the children carry the bread trays?', options: ['The van got stuck at the end of the street', 'The driver was ill', 'Mrs. Lind asked them to deliver bread to neighbors', 'The shop door was blocked'] },
    ],
  },

  // ---------- long ----------
  {
    id: 'island-post',
    length: 'long',
    title: 'Mail for the Island',
    text: `Twice a week a small boat carries the mail to the island of Hesk, which has forty-two people, one shop and more sheep than anyone has bothered to count. The boat leaves the mainland harbor at seven in the morning, if the sea allows.

The postman, Erik, has made the trip for eleven years. He knows every house on the island by its door: the yellow one that sticks, the one with a bell shaped like a fish, the one where an old dog waits on the step and expects a biscuit. Most of the mail is ordinary. There are bills, catalogs and letters from relatives on the mainland.

In winter the sea is often too rough to cross. Once, a storm kept the boat in the harbor for nine days. When Erik finally landed, half the island was waiting on the pier. They were not waiting for letters. The shop had run out of flour, and Erik’s boat was also carrying sacks of it from the mainland bakery.

Since then, the islanders have kept a shared store of flour, rice and candles in the old schoolhouse. Erik still brings the mail, but nobody has to wait on the pier anymore.

The strangest thing he ever delivered was a parcel addressed only to “The person who plays the violin on the hill at sunset.” He did not know who that was. He left the parcel at the shop with a note. Three days later it was gone. He has heard the violin many evenings since, but he has never seen who plays it, and he has decided not to ask.`,
    questions: [
      { q: 'How often does the mail boat go to the island?', options: ['Twice a week', 'Every day', 'Once a month', 'Only in summer'] },
      { q: 'Why was half the island waiting on the pier after the storm?', options: ['The shop had run out of flour', 'They wanted their letters', 'They were leaving the island', 'They were worried about Erik'] },
      { q: 'What did the islanders set up after that winter?', options: ['A shared store in the old schoolhouse', 'A second boat', 'A bakery on the island', 'A radio to call the mainland'] },
    ],
  },
  {
    id: 'night-observatory',
    length: 'long',
    title: 'The Rooftop Telescope',
    text: `When the old cinema closed, the building stood empty for three years. Then a group of neighbors rented the flat roof for a very small amount, carried up a secondhand telescope and called themselves the Rooftop Sky Club.

The first winter was hard. The telescope was heavy, the stairs were steep and the city lights made faint stars disappear. On most nights the members could see only the moon, a few bright planets and the red light on top of the radio mast. Several people gave up.

The ones who stayed learned to work with what they had. They built a light shield from black cloth and wooden poles. They made star charts for the city sky, showing only the stars bright enough to see through the glow. And they began to keep a logbook, writing down what they saw each night, the weather and who was there.

In the second year the club started open evenings on the first Friday of each month. Anyone could climb the stairs and look. Children came with their parents, and the queue for the telescope sometimes reached the stairwell. A volunteer stood by with a flask of soup and a red torch, which lets your eyes stay used to the dark.

The best night in the logbook is from a cold October. A power cut darkened the whole district for two hours. For the first time, members could see the faint band of the Milky Way stretching over the rooftops. Someone wrote the time in large letters, and below it, in smaller letters, “Everyone was quiet.”`,
    questions: [
      { q: 'What made faint stars hard to see from the roof?', options: ['The city lights', 'The old telescope', 'Clouds from the river', 'The red torch'] },
      { q: 'When were the open evenings held?', options: ['The first Friday of each month', 'Every Saturday', 'Only in winter', 'On nights with a full moon'] },
      { q: 'What made the October night special?', options: ['A power cut let them see the Milky Way', 'A new telescope arrived', 'They saw a comet', 'The club had its biggest queue'] },
    ],
  },
  {
    id: 'wool-mill',
    length: 'long',
    title: 'The River Mill',
    text: `On the edge of the valley stands a stone mill that once made wool blankets for half the country. The water wheel is still there, turning slowly, but for many years it powered nothing. The machines inside were silent and covered in dust.

Grace grew up in the village and remembered the sound of the mill from her childhood: a steady clatter that you heard on every street. After working as an engineer in the city for twenty years, she came home with a plan. She wanted to make the mill run again, not as a museum, but as a working workshop.

It took four years. The wheel needed new paddles made of oak. The belts that carried power from the wheel to the looms had rotted and had to be cut and sewn by hand. Two of the looms were beyond repair, so Grace used their parts to fix a third. Volunteers came on weekends, and a retired weaver named Hugh taught them how to set up the threads, which can take a whole day for a single blanket.

Today the mill makes about two hundred blankets a year, each one with a narrow stripe of blue at the edge, the same color the mill used a century ago. The wool comes from sheep on the hills above the village. Visitors can watch the looms work on Saturdays, and many of them ask the same question: why not use electric motors, which would be faster?

Grace always gives the same answer. The river is free, it never takes a day off, and the slower speed is gentler on the wool. Then she asks them to stand still and listen to the clatter for a minute.`,
    questions: [
      { q: 'What was Grace’s job before she came home?', options: ['Engineer', 'Weaver', 'Teacher', 'Farmer'] },
      { q: 'How did Grace fix the third loom?', options: ['She used parts from two broken looms', 'She bought new parts in the city', 'Hugh built new parts', 'She used an electric motor'] },
      { q: 'Which reason does Grace give for using the river?', options: ['It is free and gentler on the wool', 'Electric motors are too loud', 'Visitors prefer old machines', 'The law requires it'] },
    ],
  },
  {
    id: 'orchestra-bus',
    length: 'long',
    title: 'The Touring Band',
    text: `The town band had never played outside its own park. It had twenty-three members, the youngest twelve and the oldest eighty-one, and it practiced every Thursday in the back room of the fire station. When an invitation came to play at a music festival in the capital, nobody believed it at first.

The festival offered a stage and a small payment, but no travel. The band would have to get there on its own, four hours away by road, with a tuba, two drums, a box of music stands and the conductor’s cat, which refused to stay home with anyone.

They held a bake sale, a car wash and a quiz night at the pub. In six weeks they raised enough to rent an old coach for the day. The driver was the brother of the second trumpet player, and he agreed to drive for the price of lunch.

On the morning of the festival the coach broke down an hour from the capital. The band waited at the side of the road while the driver looked at the engine. After forty minutes the conductor stood on a bench at a petrol station and said they might as well practice. They set up the music stands between the pumps and played their whole program.

A crowd gathered. A man filming with his phone turned out to work for the festival. He called the organizers, who sent a minibus and moved the band’s slot to the evening. That night they played to more people than live in their whole town. Their best applause, though, came at the petrol station, where the staff had cheered after every piece.`,
    questions: [
      { q: 'Where did the band usually practice?', options: ['In the back room of the fire station', 'In the park', 'At the pub', 'In the school hall'] },
      { q: 'How did the band raise money for the trip?', options: ['A bake sale, a car wash and a quiz night', 'The festival paid for travel', 'The town council gave a grant', 'They sold tickets to a concert'] },
      { q: 'What happened after they played at the petrol station?', options: ['A festival worker called for a minibus', 'The coach started again', 'They went home', 'The festival cancelled their slot'] },
    ],
  },
];

export const passagesFor = (length: PassageLength) => PASSAGES.filter((p) => p.length === length);

export const paragraphsOf = (text: string) =>
  text
    .split(/\n\s*\n/)
    .map((p) => p.trim().split(/\s+/).filter(Boolean))
    .filter((p) => p.length > 0);

export const wordCount = (text: string) => paragraphsOf(text).reduce((s, p) => s + p.length, 0);
