/**
 * Concrete, easy-to-picture nouns in ten topics. No two words are within one letter of each
 * other (a test checks), so a small typo can only ever mean one word.
 */
export const TOPICS: Record<string, readonly string[]> = {
  fruit: ['apple', 'banana', 'cherry', 'grape', 'lemon', 'mango', 'peach', 'pear', 'plum', 'melon'],
  animal: ['tiger', 'rabbit', 'horse', 'zebra', 'camel', 'eagle', 'whale', 'mouse', 'sheep', 'turtle'],
  kitchen: ['spoon', 'kettle', 'plate', 'oven', 'bowl', 'ladle', 'teapot', 'sink', 'napkin', 'grater'],
  clothes: ['jacket', 'scarf', 'glove', 'boot', 'sock', 'shirt', 'sweater', 'belt', 'apron', 'cap'],
  weather: ['cloud', 'storm', 'hail', 'snow', 'thunder', 'fog', 'breeze', 'frost', 'rainbow', 'sunshine'],
  tool: ['hammer', 'saw', 'drill', 'wrench', 'ladder', 'shovel', 'rake', 'chisel', 'pliers', 'axe'],
  vehicle: ['train', 'truck', 'bus', 'bicycle', 'rocket', 'canoe', 'tractor', 'taxi', 'scooter', 'helicopter'],
  body: ['elbow', 'knee', 'finger', 'ankle', 'shoulder', 'thumb', 'wrist', 'chin', 'heel', 'nose'],
  music: ['drum', 'piano', 'violin', 'guitar', 'flute', 'trumpet', 'harp', 'banjo', 'cello', 'whistle'],
  place: ['library', 'bakery', 'museum', 'castle', 'harbor', 'airport', 'garden', 'school', 'bridge', 'temple'],
};

export const ALL_WORDS: readonly string[] = Object.values(TOPICS).flat();

const topicOf = new Map<string, string>();
for (const [t, ws] of Object.entries(TOPICS)) for (const w of ws) topicOf.set(w, t);
export const wordTopic = (w: string) => topicOf.get(w);
