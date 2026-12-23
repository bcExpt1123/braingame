import { NAMES } from '../nametags/people';
import { randomInt, type Rng } from '../../core/utils/random';

/**
 * Our own story templates for Story Recall. Every name, place, time and number is drawn fresh for
 * each story, so a replay needs fresh memory. Each template has six parts; shorter stories use
 * fewer of them. Each part carries the facts it states, and some name an event for order questions.
 */

export type FactKind = 'who' | 'where' | 'when' | 'how many' | 'what' | 'order';

export interface Fact {
  kind: FactKind;
  q: string;
  answer: string;
  /** Where wrong options come from: a pool below, or 'num' for numbers near the answer. */
  cat: string;
  /** How a value is shown, with % for the value: "a %" shows "a kite". */
  wrap?: string;
}

export interface Part {
  text: string;
  facts: Fact[];
  /** A short description of what happens, for "what happened next" questions. */
  event?: string;
}

export interface Story {
  template: string;
  title: string;
  parts: Part[];
  /** Every value used in the story, by pool: the best wrong options are other details of the same story. */
  used: Record<string, string[]>;
}

export const POOLS: Record<string, string[]> = {
  name: NAMES,
  day: ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'],
  hour: ['7 o’clock', '8 o’clock', '9 o’clock', '10 o’clock', '11 o’clock', 'noon', '1 o’clock', '2 o’clock', '3 o’clock', '4 o’clock', '5 o’clock', '6 o’clock'],
  street: ['Willow', 'Harbor', 'Chestnut', 'Mill', 'Station', 'Bridge', 'Orchard', 'Castle', 'Canal', 'Maple'],
  fruit: ['pears', 'plums', 'lemons', 'peaches', 'apples', 'figs', 'apricots', 'oranges'],
  craft: ['wooden spoons', 'woven baskets', 'clay cups', 'knitted hats', 'paper lanterns', 'glass beads'],
  snack: ['cheese pie', 'bag of chestnuts', 'cinnamon roll', 'slice of melon', 'honey cake', 'pretzel'],
  shop: ['bakery', 'bookshop', 'pharmacy', 'hardware store', 'flower shop', 'post office'],
  item: ['a loaf of rye bread', 'a box of matches', 'a pair of gloves', 'a jar of honey', 'some stamps', 'a ball of string'],
  city: ['Lindhaven', 'Brookfield', 'Marrow Bay', 'Eastwick', 'Pinegate', 'Coldwater', 'Redmoor', 'Ashby', 'Fairport', 'Highcliff'],
  letter: ['A', 'B', 'C', 'D', 'E', 'F'],
  topic: ['old lighthouses', 'desert plants', 'the history of maps', 'deep-sea fish', 'mountain birds', 'ancient bridges'],
  transport: ['taxi', 'bus', 'bicycle', 'tram'],
  gift: ['kite', 'board game', 'paint set', 'telescope', 'jigsaw puzzle', 'music box'],
  flavor: ['chocolate', 'lemon', 'strawberry', 'carrot', 'vanilla', 'coconut'],
  deco: ['paper stars', 'fresh berries', 'sugar flowers', 'tiny flags', 'silver sprinkles'],
  game: ['musical chairs', 'a treasure hunt', 'tug of war', 'hide and seek', 'a sack race'],
  favor: ['a balloon', 'a paper crown', 'a bag of marbles', 'a slice of cake', 'a small plant'],
  dog: ['Pepper', 'Biscuit', 'Juniper', 'Rocket', 'Mango', 'Pickle', 'Tofu', 'Clover'],
  park: ['Elm', 'Riverside', 'Hilltop', 'Meadow', 'Lakeside', 'Fern'],
  spot: ['duck pond', 'playground', 'tennis courts', 'rose garden', 'bandstand', 'old greenhouse'],
  worker: ['gardener', 'ice-cream seller', 'park ranger', 'café owner', 'bus driver'],
  landmark: ['statue of a horse', 'bus stop', 'big oak tree', 'fountain', 'library steps'],
  thing: ['tennis ball', 'stick', 'glove', 'pine cone', 'sock'],
  treat: ['lemon cakes', 'oat biscuits', 'jam tarts', 'cheese scones', 'banana muffins'],
  school: ['Oakfield', 'Riverbank', 'Northgate', 'Sunnyside', 'Greenway', 'Stonebridge'],
  cause: ['a new library', 'the school garden', 'a trip to the coast', 'new football nets', 'music lessons'],
  color: ['green', 'orange', 'purple', 'blue', 'red', 'golden'],
  hill: ['Fox', 'Raven', 'Heather', 'Windy', 'Beacon', 'Pebble'],
  animal: ['hare', 'deer', 'fox', 'badger', 'pheasant', 'stoat'],
  rest: ['waterfall', 'stone wall', 'old chapel', 'shepherd’s hut', 'little lake'],
  food: ['egg sandwiches', 'cold pasta', 'apples and cheese', 'tomato soup from a flask', 'leftover pizza'],
  find: ['feather', 'silver button', 'snail shell', 'lost glove', 'smooth white stone'],
};

/** Draws values for one story, never the same value twice from a pool. */
export class Picker {
  used: Record<string, string[]> = {};
  constructor(private rng: Rng) {}
  one(cat: string): string {
    const taken = this.used[cat] ?? [];
    const free = POOLS[cat].filter((v) => !taken.includes(v));
    const v = free[randomInt(free.length, this.rng)];
    this.used[cat] = [...taken, v];
    return v;
  }
  num(min: number, max: number): number {
    return min + randomInt(max - min + 1, this.rng);
  }
}

const f = (kind: FactKind, q: string, answer: string | number, cat: string, wrap?: string): Fact => ({ kind, q, answer: String(answer), cat, ...(wrap ? { wrap } : {}) });

/** A value as the question shows it. */
export const shown = (fact: Fact, value: string) => (fact.wrap ? fact.wrap.replace('%', value) : value);

type Template = { id: string; build: (p: Picker) => { title: string; parts: Part[] } };

export const TEMPLATES: Template[] = [
  {
    id: 'market',
    build: (p) => {
      const a = p.one('name');
      const b = p.one('name');
      const day = p.one('day');
      const street = p.one('street');
      const n = p.num(3, 9);
      const fruit = p.one('fruit');
      const craft = p.one('craft');
      const snack = p.one('snack');
      const bells = p.num(3, 11);
      const shop = p.one('shop');
      const item = p.one('item');
      const home = p.one('hour');
      return {
        title: 'Market Morning',
        parts: [
          { text: `On ${day} morning, ${a} walked to the market on ${street} Street.`, facts: [f('when', `On which day did ${a} go to the market?`, day, 'day'), f('where', 'On which street was the market?', street, 'street')] },
          { text: `At the fruit stall ${a} bought ${n} ${fruit}, because they were on sale.`, event: `bought ${fruit}`, facts: [f('how many', `How many ${fruit} did ${a} buy?`, n, 'num'), f('what', `Which fruit did ${a} buy?`, fruit, 'fruit')] },
          { text: `Near the fountain ${a} met ${b}, who was selling ${craft}.`, event: `met ${b}`, facts: [f('who', `Who did ${a} meet near the fountain?`, b, 'name'), f('what', `What was ${b} selling?`, craft, 'craft')] },
          { text: `They shared a ${snack} and talked until the church bell rang ${bells} times.`, event: `shared a ${snack}`, facts: [f('what', 'What did they share?', snack, 'snack'), f('how many', 'How many times did the church bell ring?', bells, 'num')] },
          { text: `On the way home ${a} stopped at the ${shop} for ${item}.`, event: `stopped at the ${shop}`, facts: [f('where', `Where did ${a} stop on the way home?`, shop, 'shop'), f('what', `What did ${a} get there?`, item, 'item')] },
          { text: `${a} was home by ${home}, just before it started to rain.`, facts: [f('when', `What time was ${a} home?`, home, 'hour')] },
        ],
      };
    },
  },
  {
    id: 'train',
    build: (p) => {
      const a = p.one('name');
      const b = p.one('name');
      const hour = p.one('hour');
      const from = p.one('city');
      const to = p.one('city');
      const stop = p.one('city');
      const seat = p.num(12, 68);
      const coach = p.one('letter');
      const topic = p.one('topic');
      const delay = p.num(5, 25);
      const snack = p.one('snack');
      const transport = p.one('transport');
      return {
        title: 'The Evening Train',
        parts: [
          { text: `${a} caught the ${hour} train from ${from} to ${to}.`, facts: [f('when', `Which train did ${a} catch?`, hour, 'hour'), f('where', `Which town did ${a} leave from?`, from, 'city')] },
          { text: `The train was crowded, and ${a} found seat ${seat} in coach ${coach}.`, event: `found a seat`, facts: [f('how many', `What was ${a}’s seat number?`, seat, 'num'), f('what', 'Which coach was the seat in?', coach, 'letter')] },
          { text: `Across the aisle, ${b} was reading a book about ${topic}.`, event: `noticed ${b} reading`, facts: [f('who', 'Who was reading across the aisle?', b, 'name'), f('what', 'What was the book about?', topic, 'topic')] },
          { text: `At ${stop} the train waited ${delay} minutes while a signal was fixed.`, event: `the train waited at ${stop}`, facts: [f('where', 'Where did the train wait for a signal?', stop, 'city'), f('how many', 'How many minutes did it wait?', delay, 'num')] },
          { text: `${b} offered ${a} a ${snack}, and they talked the rest of the way.`, event: `${b} offered a ${snack}`, facts: [f('what', `What did ${b} offer?`, snack, 'snack')] },
          { text: `They reached ${to} after dark, and ${a} took a ${transport} home.`, event: `reached ${to}`, facts: [f('where', `Where was ${a} going?`, to, 'city'), f('what', `How did ${a} get home from the station?`, transport, 'transport', 'by %')] },
        ],
      };
    },
  },
  {
    id: 'party',
    build: (p) => {
      const a = p.one('name');
      const b = p.one('name');
      const c = p.one('name');
      const age = p.num(6, 12);
      const day = p.one('day');
      const guests = p.num(5, 14);
      const gift = p.one('gift');
      const game = p.one('game');
      const flavor = p.one('flavor');
      const deco = p.one('deco');
      const end = p.one('hour');
      const favor = p.one('favor');
      return {
        title: 'A Party in the Garden',
        parts: [
          { text: `${a} turned ${age} on ${day}, and the party was held in the garden.`, facts: [f('how many', `How old did ${a} turn?`, age, 'num'), f('when', 'On which day was the party?', day, 'day')] },
          { text: `${guests} friends came, and ${b} arrived first with a ${gift}.`, event: `${b} arrived`, facts: [f('how many', 'How many friends came?', guests, 'num'), f('who', 'Who arrived first?', b, 'name'), f('what', `What did ${b} bring?`, gift, 'gift', 'a %')] },
          { text: `The table was covered with ${deco}, and a radio played old songs.`, event: 'the table was set', facts: [f('what', 'What covered the table?', deco, 'deco')] },
          { text: `Everyone played ${game}, and ${c} won.`, event: `everyone played ${game}`, facts: [f('what', 'Which game did they play?', game, 'game'), f('who', 'Who won the game?', c, 'name')] },
          { text: `Then the ${flavor} cake came out, and ${a} blew out every candle at once.`, event: 'the cake came out', facts: [f('what', 'What flavor was the cake?', flavor, 'flavor')] },
          { text: `The last guests left at ${end}, each carrying ${favor}.`, event: 'the guests went home', facts: [f('when', 'When did the last guests leave?', end, 'hour'), f('what', 'What did each guest take home?', favor, 'favor')] },
        ],
      };
    },
  },
  {
    id: 'dog',
    build: (p) => {
      const a = p.one('name');
      const h = p.one('name');
      const dog = p.one('dog');
      const park = p.one('park');
      const day = p.one('day');
      const spotA = p.one('spot');
      const spotB = p.one('spot');
      const worker = p.one('worker');
      const mins = p.num(15, 50);
      const landmark = p.one('landmark');
      const thing = p.one('thing');
      const n = p.num(4, 12);
      const treat = p.one('treat');
      return {
        title: 'The Runaway Dog',
        parts: [
          { text: `${a}’s dog, ${dog}, slipped off the lead in ${park} Park on ${day}.`, facts: [f('who', `What was ${a}’s dog called?`, dog, 'dog'), f('where', 'In which park did the dog run off?', park, 'park')] },
          { text: `${a} searched by the ${spotA} first, calling ${dog}’s name.`, event: `searched by the ${spotA}`, facts: [f('where', `Where did ${a} search first?`, spotA, 'spot')] },
          { text: `Next ${a} asked the ${worker} at the ${spotB}, who had seen nothing.`, event: `asked the ${worker}`, facts: [f('who', `Who did ${a} ask for help?`, worker, 'worker', 'the %'), f('where', `Where was the ${worker}?`, spotB, 'spot')] },
          { text: `After ${mins} minutes, ${h} phoned to say ${dog} was sitting by the ${landmark}.`, event: `${h} phoned`, facts: [f('how many', 'How many minutes passed before the phone call?', mins, 'num'), f('who', 'Who phoned?', h, 'name'), f('where', `Where was ${dog} found?`, landmark, 'landmark', 'by the %')] },
          { text: `${dog} was muddy but wagging, with a ${thing} in its mouth.`, event: `${dog} came back muddy`, facts: [f('what', `What did ${dog} have in its mouth?`, thing, 'thing', 'a %')] },
          { text: `To say thank you, ${a} baked ${h} ${n} ${treat}.`, event: `${a} baked ${treat}`, facts: [f('how many', `How many ${treat} did ${a} bake?`, n, 'num'), f('what', `What did ${a} bake as thanks?`, treat, 'treat')] },
        ],
      };
    },
  },
  {
    id: 'bakesale',
    build: (p) => {
      const a = p.one('name');
      const b = p.one('name');
      const c = p.one('name');
      const school = p.one('school');
      const day = p.one('day');
      const cause = p.one('cause');
      const n = p.num(12, 40);
      const treat = p.one('treat');
      const color = p.one('color');
      const open = p.one('hour');
      const end = p.one('hour');
      const money = p.num(60, 240);
      const more = p.num(10, 50);
      return {
        title: 'The Bake Sale',
        parts: [
          { text: `${school} School held a bake sale on ${day} to raise money for ${cause}.`, facts: [f('where', 'Which school held the bake sale?', school, 'school'), f('what', 'What was the money for?', cause, 'cause')] },
          { text: `${a} baked ${n} ${treat} the night before.`, event: `${a} baked ${treat}`, facts: [f('how many', `How many ${treat} did ${a} bake?`, n, 'num'), f('what', `What did ${a} bake?`, treat, 'treat')] },
          { text: `${b} painted the sign in big ${color} letters.`, event: `${b} painted the sign`, facts: [f('who', 'Who painted the sign?', b, 'name'), f('what', 'What color were the letters?', color, 'color')] },
          { text: `The doors opened at ${open}, and the first customer was ${c}.`, event: 'the doors opened', facts: [f('when', 'When did the doors open?', open, 'hour'), f('who', 'Who was the first customer?', c, 'name')] },
          { text: `Everything was sold by ${end}, even the burnt ones.`, event: 'everything was sold', facts: [f('when', 'By what time was everything sold?', end, 'hour')] },
          { text: `They raised ${money} dollars, ${more} more than last year.`, event: 'they counted the money', facts: [f('how many', 'How many dollars did they raise?', money, 'num'), f('how many', 'How much more was that than last year?', more, 'num')] },
        ],
      };
    },
  },
  {
    id: 'hill',
    build: (p) => {
      const a = p.one('name');
      const b = p.one('name');
      const hill = p.one('hill');
      const start = p.one('hour');
      const km = p.num(2, 9);
      const animal = p.one('animal');
      const rest = p.one('rest');
      const food = p.one('food');
      const photos = p.num(8, 40);
      const find = p.one('find');
      const back = p.one('hour');
      return {
        title: 'A Walk up the Hill',
        parts: [
          { text: `${a} and ${b} set off up ${hill} Hill at ${start}.`, facts: [f('who', `Who walked with ${a}?`, b, 'name'), f('where', 'Which hill did they climb?', hill, 'hill', '% Hill'), f('when', 'When did they set off?', start, 'hour')] },
          { text: `After ${km} kilometers they saw a ${animal} cross the path.`, event: `they saw a ${animal}`, facts: [f('how many', `After how many kilometers did they see the ${animal}?`, km, 'num'), f('what', 'Which animal crossed the path?', animal, 'animal', 'a %')] },
          { text: `They ate lunch by the ${rest}: ${food}.`, event: 'they ate lunch', facts: [f('where', 'Where did they eat lunch?', rest, 'rest', 'by the %'), f('what', 'What did they eat?', food, 'food')] },
          { text: `At the top, ${b} took ${photos} photos of the view.`, event: `${b} took photos`, facts: [f('how many', `How many photos did ${b} take?`, photos, 'num')] },
          { text: `On the way down, ${a} found a ${find} in the grass.`, event: `${a} found a ${find}`, facts: [f('what', `What did ${a} find?`, find, 'find', 'a %')] },
          { text: `They were back at the gate by ${back}, tired and happy.`, event: 'they got back to the gate', facts: [f('when', 'When were they back at the gate?', back, 'hour')] },
        ],
      };
    },
  },
];

export const LENGTHS = ['short', 'medium', 'long'] as const;
export type Length = (typeof LENGTHS)[number];
/** Which of the six parts a story of each length uses. */
export const PARTS_FOR: Record<Length, number[]> = { short: [0, 1, 3, 5], medium: [0, 1, 2, 3, 5], long: [0, 1, 2, 3, 4, 5] };

export function buildStory(template: Template, length: Length, rng: Rng): Story {
  const p = new Picker(rng);
  const { title, parts } = template.build(p);
  return { template: template.id, title, parts: PARTS_FOR[length].map((i) => parts[i]), used: p.used };
}

