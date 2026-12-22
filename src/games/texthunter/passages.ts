/**
 * Our own passages for Text Hunter: notices, short articles and stories full of names, dates and
 * numbers. Paragraphs are separated by a blank line. Each fact's answer `a` appears exactly once in
 * its passage (compared word by word, ignoring case and punctuation); tapping any word of it counts.
 *
 * short: about 60 words, medium: about 120, long: about 220.
 */
export type PassageLength = 'short' | 'medium' | 'long';
export const PASSAGE_LENGTHS: PassageLength[] = ['short', 'medium', 'long'];

export interface Fact {
  /** The question shown before the page. */
  q: string;
  /** The words that answer it, exactly as in the passage. */
  a: string;
}

export interface Passage {
  id: string;
  length: PassageLength;
  title: string;
  text: string;
  facts: Fact[];
}

export const PASSAGES: Passage[] = [
  // ---------- short ----------
  {
    id: 'pool',
    length: 'short',
    title: 'Riverside Pool',
    text: `The Riverside pool reopens on Monday 3 April after repairs to the roof. It is open from 7 am to 9 pm on weekdays and from 8 am to 6 pm at weekends.

Lane swimming is on Thursday evenings. A single swim costs 4 pounds, and children under five swim free. Ask for Ellen at the front desk about lessons.`,
    facts: [
      { q: 'What date does the pool reopen?', a: '3 April' },
      { q: 'How much does a single swim cost?', a: '4 pounds' },
      { q: 'Who should you ask about lessons?', a: 'Ellen' },
    ],
  },
  {
    id: 'bakery',
    length: 'short',
    title: 'Corner Bakery',
    text: `Hollis Bakery on Wren Street has been baking bread since 1962. The ovens start at four in the morning, and the first loaves are ready by six.

On Fridays the bakery sells a plum cake made from a family recipe. Owner Marta Hollis says the secret is a pinch of cardamom. The shop is closed every Tuesday.`,
    facts: [
      { q: 'Since what year has the bakery baked bread?', a: '1962' },
      { q: 'Which spice is the secret of the cake?', a: 'cardamom' },
      { q: 'On which day is the shop closed?', a: 'Tuesday' },
    ],
  },
  {
    id: 'lost-cat',
    length: 'short',
    title: 'Lost Cat',
    text: `Lost: a grey cat called Pepper, last seen near the station car park on Sunday evening. She is small, with one white paw and a green collar with a bell.

She is friendly but shy and may hide under parked cars. If you see her, please call Jonas on 0791 448 220. A reward of 50 pounds is offered.`,
    facts: [
      { q: 'What is the cat’s name?', a: 'Pepper' },
      { q: 'What color is the collar?', a: 'green' },
      { q: 'How big is the reward?', a: '50 pounds' },
    ],
  },
  {
    id: 'book-club',
    length: 'short',
    title: 'Book Club',
    text: `The Elm Road book club meets on the second Wednesday of every month in the library reading room. This month the group is reading a novel about a lighthouse keeper on a stormy northern island.

New members are welcome. Tea is served at seven, and the talk begins at half past. Please bring your own cup. The organizer is Priya.`,
    facts: [
      { q: 'On which day of the week does the club meet?', a: 'Wednesday' },
      { q: 'Who is the organizer?', a: 'Priya' },
      { q: 'What should you bring?', a: 'your own cup' },
    ],
  },
  {
    id: 'garden-show',
    length: 'short',
    title: 'Garden Show',
    text: `The village garden show takes place on Saturday 14 August in the school field. There are prizes for the longest runner bean, the heaviest pumpkin and the best jar of jam.

Last year the pumpkin prize went to Arthur Penn, whose pumpkin weighed 38 kilos. Entry forms are at the post office, and entry costs 2 pounds.`,
    facts: [
      { q: 'Where does the show take place?', a: 'the school field' },
      { q: 'Who won the pumpkin prize last year?', a: 'Arthur Penn' },
      { q: 'How much did last year’s winning pumpkin weigh?', a: '38 kilos' },
    ],
  },

  // ---------- medium ----------
  {
    id: 'ferry',
    length: 'medium',
    title: 'The Island Ferry',
    text: `The ferry to Hesk Island leaves Port Marrow twice a day, at 8:15 and at 16:40. The crossing takes about 50 minutes in calm weather. In winter the afternoon boat may be cancelled if the wind is strong, so travelers should check the harbor board before buying a ticket.

A return ticket costs 18 pounds for adults and 9 pounds for children. Bicycles travel free, but cars must be booked at least two days ahead, as the deck holds only twelve.

The ferry is called the Morning Gull. It was built in 1988 and is captained by Ingrid Sola, who has made the crossing more than six thousand times. Hot drinks are sold on the upper deck.`,
    facts: [
      { q: 'At what time does the afternoon ferry leave?', a: '16:40' },
      { q: 'How long does the crossing take?', a: '50 minutes' },
      { q: 'What is the ferry called?', a: 'Morning Gull' },
      { q: 'Who is the captain?', a: 'Ingrid Sola' },
    ],
  },
  {
    id: 'museum',
    length: 'medium',
    title: 'Town Museum',
    text: `The town museum stands in the old corn exchange on Market Square. It opened in 1921 with a single room of farm tools. Today it fills three floors.

The ground floor shows the history of the canal, including a full-size model of a narrowboat called Patience. The first floor holds a collection of 400 clocks, the largest in the region. The top floor is used for changing shows; this spring it hosts drawings by local artist Tobias Wren.

Entry is free on the first Sunday of each month. On other days tickets cost 6 pounds. The museum café is run by volunteers and is famous for its lemon cake.`,
    facts: [
      { q: 'In what year did the museum open?', a: '1921' },
      { q: 'What is the model narrowboat called?', a: 'Patience' },
      { q: 'How many clocks are in the collection?', a: '400' },
      { q: 'Whose drawings are shown this spring?', a: 'Tobias Wren' },
    ],
  },
  {
    id: 'marathon',
    length: 'medium',
    title: 'City Marathon',
    text: `More than 9,000 runners took part in this year’s city marathon on a cool, cloudy Sunday. The race started at the cathedral at nine o’clock and finished in Victoria Park.

The winner was Samuel Okoro, who crossed the line in 2 hours 11 minutes, almost a minute ahead of last year’s champion. The fastest woman was Lena Brandt, a teacher from the coast, in 2 hours 29 minutes.

The oldest runner was 84-year-old Harold Finch, who finished in just under six hours and was cheered all the way down the final street. Organizers say the race raised 600,000 pounds for local hospitals.`,
    facts: [
      { q: 'Where did the race finish?', a: 'Victoria Park' },
      { q: 'Who won the marathon?', a: 'Samuel Okoro' },
      { q: 'What was the fastest woman’s job?', a: 'teacher' },
      { q: 'How much money did the race raise?', a: '600,000 pounds' },
    ],
  },
  {
    id: 'orchard',
    length: 'medium',
    title: 'The Old Orchard',
    text: `Behind the church in Ashby there is an orchard of 70 apple trees, some of them more than a century old. It belonged to the Greaves family until 1995, when it was given to the village.

Every October volunteers pick the apples and press them into juice in a wooden press from 1910. Most of the trees are a sweet red apple called Ashby Rose, which grows nowhere else. Last year the volunteers made 1,200 bottles of juice.

The orchard is looked after by a gardener named Clara Moss. She plants two new trees every winter, grown from cuttings of the oldest ones, so the orchard never grows old all at once.`,
    facts: [
      { q: 'How many apple trees are in the orchard?', a: '70' },
      { q: 'What is the local apple called?', a: 'Ashby Rose' },
      { q: 'How many bottles of juice were made last year?', a: '1,200' },
      { q: 'Who looks after the orchard?', a: 'Clara Moss' },
    ],
  },
  {
    id: 'train-change',
    length: 'medium',
    title: 'Timetable Change',
    text: `From Monday 6 May, trains on the Valley Line will run to a new timetable. The first train from Kelby will leave at 5:52, eight minutes earlier than now, and the last train back will leave the city at 23:10.

Because of work on the bridge at Fenwick, trains will not stop at Fenwick until the end of June. A bus will run between Fenwick and Dale Cross instead, leaving from outside the post office.

On Saturdays an extra train will run at lunchtime to help shoppers. Tickets bought before the change are still valid. For questions, call the help line on 0300 555 0142 or ask staff at any station.`,
    facts: [
      { q: 'From which date does the new timetable start?', a: 'Monday 6 May' },
      { q: 'At what time does the first train leave Kelby?', a: '5:52' },
      { q: 'Until when will trains not stop at Fenwick?', a: 'the end of June' },
      { q: 'Where does the replacement bus leave from?', a: 'outside the post office' },
    ],
  },

  // ---------- long ----------
  {
    id: 'lighthouse',
    length: 'long',
    title: 'The Grey Point Lighthouse',
    text: `The lighthouse at Grey Point was built in 1847 to warn ships away from the rocks known as the Teeth. It stands 31 meters tall and is painted with red and white bands, so that sailors can tell it apart from the plain white tower at Low Head further south.

For more than a century the light was kept by families who lived in the cottages at its foot. The best known was the Harker family. Thomas Harker kept the light for 42 years, and his daughter Ada took over after him. In 1893 Ada rowed out alone in a storm to rescue five fishermen whose boat had been driven onto the rocks. A painting of the rescue hangs in the village hall.

The light was made automatic in 1974, and the last keeper, Walter Dunn, left the point that summer. Today the cottages are a small museum. Visitors can climb the 154 steps to the lamp room on weekends between April and October.

The lamp still turns every night. It shows two white flashes every fifteen seconds and can be seen from 24 miles away. On foggy nights a horn sounds once a minute, and people in the village say they sleep better when they can hear it.`,
    facts: [
      { q: 'In what year was the lighthouse built?', a: '1847' },
      { q: 'What are the rocks called?', a: 'the Teeth' },
      { q: 'How many fishermen did Ada rescue?', a: 'five fishermen' },
      { q: 'Who was the last keeper?', a: 'Walter Dunn' },
      { q: 'How many steps lead to the lamp room?', a: '154' },
      { q: 'From how far away can the light be seen?', a: '24 miles' },
    ],
  },
  {
    id: 'festival',
    length: 'long',
    title: 'Summer Music Festival',
    text: `The Brookfield Summer Festival returns for its twentieth year from Friday 18 July to Sunday 20 July. Around 15,000 visitors are expected over the three days, and the main stage will be in Larch Meadow, on the far side of the river from the town.

Friday night opens with the Brookfield Brass Band, followed by the folk singer Nora Vale. Saturday is the busiest day, with eleven acts on two stages. The evening ends with a set by the dance group Paper Lanterns, who started as students at the town college. On Sunday afternoon the children’s tent hosts a puppet show and a drumming workshop led by Kofi Mensah.

Day tickets cost 35 pounds, and a weekend ticket costs 80 pounds. Children under twelve go free with an adult. Camping is available in the field behind the cricket ground, with showers and a small shop.

Because parking is limited, a shuttle bus will run every twenty minutes from the railway station. Organizers ask visitors to bring a refillable bottle; water points will be placed near each stage. Lost children should be taken to the blue information tent beside the main gate.`,
    facts: [
      { q: 'Where is the main stage?', a: 'Larch Meadow' },
      { q: 'Which singer plays on Friday night?', a: 'Nora Vale' },
      { q: 'Who leads the drumming workshop?', a: 'Kofi Mensah' },
      { q: 'How much does a weekend ticket cost?', a: '80 pounds' },
      { q: 'How often does the shuttle bus run?', a: 'every twenty minutes' },
      { q: 'What color is the information tent?', a: 'blue' },
    ],
  },
  {
    id: 'explorer',
    length: 'long',
    title: 'Across the Ice',
    text: `In the winter of 1931, a young mapmaker named Elsa Lindqvist set out to cross the frozen lake of Vattern Mor on skis. The lake is 96 kilometers long, and no one was known to have crossed it alone in winter.

She carried a sled loaded with food for twelve days, a small tent, a compass and a notebook. Her plan was to cover eight kilometers a day, sleeping on the ice and keeping to the eastern shore, where the ice was thickest.

On the fourth day a storm forced her to stay in her tent for two nights. On the seventh day she found a crack in the ice too wide to cross and had to walk around it, losing almost a full day. Her notebook records that she ate her last chocolate on the ninth day and sang to keep warm.

Elsa reached the village of Norrby at the north end of the lake on the eleventh day, thin and sunburned but unhurt. The fishermen who found her thought at first she was a ghost.

She later drew the first accurate map of the lake’s islands, which was used for forty years. Her skis are kept in the town museum in Sjoholm, next to her notebook, which is open at the page where she wrote, “The ice talks all night.”`,
    facts: [
      { q: 'In what year did Elsa cross the lake?', a: '1931' },
      { q: 'How long is the lake?', a: '96 kilometers' },
      { q: 'On which shore did she plan to travel?', a: 'eastern' },
      { q: 'What did she eat the last of on the ninth day?', a: 'chocolate' },
      { q: 'Which village did she reach?', a: 'Norrby' },
      { q: 'In which town are her skis kept?', a: 'Sjoholm' },
    ],
  },
  {
    id: 'school-trip',
    length: 'long',
    title: 'Letter to Parents',
    text: `Dear parents,

Our Year 6 class will visit the Castlefield Science Centre on Thursday 12 March. The coach will leave the school gates at 8:30 sharp and return at about 15:45, so please collect your child from the main hall at the end of the day.

The trip costs 14 pounds per child, which covers the coach, entry and a workshop on electricity. Please pay at the school office by Friday 28 February. If the cost is a problem, speak to Mrs. Adeyemi in confidence; no child will miss the trip because of money.

Children should wear school uniform and comfortable shoes, as there will be a lot of walking. They will need a packed lunch in a bag with their name on it, and a drink in a plastic bottle. Glass bottles are not allowed. Please do not send phones or more than 5 pounds of pocket money for the gift shop.

Mr. Lowe, Ms. Duarte and three parent helpers will go with the class. We still need one more helper; if you can come, please reply to the office. Children with allergies or medicine should bring it in a labelled bag to give to Ms. Duarte on the morning of the trip.

Thank you,
Mr. Lowe, Year 6 teacher`,
    facts: [
      { q: 'Which place is the class visiting?', a: 'Castlefield Science Centre' },
      { q: 'At what time does the coach leave?', a: '8:30' },
      { q: 'How much does the trip cost per child?', a: '14 pounds' },
      { q: 'What is the workshop about?', a: 'electricity' },
      { q: 'Who should you talk to if the cost is a problem?', a: 'Mrs. Adeyemi' },
      { q: 'What kind of bag should medicine come in?', a: 'labelled bag' },
    ],
  },
  {
    id: 'bridge-history',
    length: 'long',
    title: 'The King’s Bridge',
    text: `The King’s Bridge is the oldest crossing on the river Aldon. The first bridge on the site was made of wood and was washed away by a flood in 1702. The stone bridge that stands today was finished in 1716 by the builder Josiah Marsh, who is said to have tested each arch by driving a cart of stones across it himself.

The bridge has seven arches. The widest, in the middle, was made tall enough for sailing barges to pass beneath without lowering their masts. For two hundred years a toll was charged to cross: a penny for a person on foot and four pence for a cart. The toll house still stands at the eastern end and is now a small tea room.

In 1944 the bridge was damaged by a lorry carrying timber, which hit the parapet and fell into the water. No one was hurt, but the repairs took eight months, and a ferry carried people across in the meantime.

Today the bridge is closed to cars and open only to walkers and cyclists. Every year on the first Saturday of June the town holds a fair on the bridge itself, with stalls along both sides. The highlight is a race of rubber ducks dropped from the middle arch; the first duck to reach the old mill wins a prize for its owner.`,
    facts: [
      { q: 'In what year did a flood wash the first bridge away?', a: '1702' },
      { q: 'Who built the stone bridge?', a: 'Josiah Marsh' },
      { q: 'How many arches does the bridge have?', a: 'seven arches' },
      { q: 'What is the toll house used as today?', a: 'tea room' },
      { q: 'How long did the repairs take in 1944?', a: 'eight months' },
      { q: 'What races from the middle arch at the fair?', a: 'rubber ducks' },
    ],
  },
];

export const passagesFor = (length: PassageLength) => PASSAGES.filter((p) => p.length === length);
