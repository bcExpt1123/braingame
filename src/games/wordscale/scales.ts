/*
 * Our own word scales: five words in order along one quality, from least to most. The steps were
 * picked to be clearly apart, so the order is not a matter of taste.
 */

export interface Scale {
  /** What the words measure, e.g. "temperature". */
  topic: string;
  /** The two ends, e.g. "coldest" → "hottest". */
  low: string;
  high: string;
  /** Five words, least to most. */
  words: readonly [string, string, string, string, string];
}

const s = (topic: string, low: string, high: string, words: Scale['words']): Scale => ({ topic, low, high, words });

export const SCALES: readonly Scale[] = [
  s('temperature', 'coldest', 'hottest', ['freezing', 'cold', 'mild', 'hot', 'boiling']),
  s('size', 'smallest', 'biggest', ['tiny', 'small', 'medium', 'large', 'enormous']),
  s('speed', 'slowest', 'fastest', ['stationary', 'slow', 'moderate', 'fast', 'supersonic']),
  s('light', 'darkest', 'brightest', ['pitch-black', 'dark', 'dim', 'bright', 'blinding']),
  s('loudness', 'quietest', 'loudest', ['silent', 'faint', 'audible', 'loud', 'deafening']),
  s('mood', 'saddest', 'happiest', ['miserable', 'sad', 'content', 'happy', 'ecstatic']),
  s('anger', 'calmest', 'angriest', ['calm', 'annoyed', 'angry', 'furious', 'enraged']),
  s('hunger', 'least hungry', 'hungriest', ['full', 'satisfied', 'peckish', 'hungry', 'starving']),
  s('wetness', 'driest', 'wettest', ['dry', 'damp', 'wet', 'soaked', 'submerged']),
  s('age', 'youngest', 'oldest', ['newborn', 'child', 'teenager', 'adult', 'elderly']),
  s('time', 'shortest', 'longest', ['second', 'minute', 'hour', 'day', 'week']),
  s('length', 'shortest', 'longest', ['millimeter', 'centimeter', 'meter', 'kilometer', 'mile']),
  s('weight', 'lightest', 'heaviest', ['feather', 'apple', 'brick', 'piano', 'elephant']),
  s('water', 'smallest', 'biggest', ['puddle', 'pond', 'lake', 'sea', 'ocean']),
  s('places', 'smallest', 'biggest', ['hamlet', 'village', 'town', 'city', 'metropolis']),
  s('stone', 'smallest', 'biggest', ['pebble', 'stone', 'rock', 'boulder', 'mountain']),
  s('wind', 'gentlest', 'strongest', ['calm', 'breeze', 'wind', 'gale', 'hurricane']),
  s('rain', 'lightest', 'heaviest', ['mist', 'drizzle', 'shower', 'downpour', 'deluge']),
  s('how often', 'least often', 'most often', ['never', 'rarely', 'sometimes', 'often', 'always']),
  s('chance', 'least likely', 'most likely', ['impossible', 'unlikely', 'possible', 'likely', 'certain']),
  s('amount', 'fewest', 'most', ['none', 'few', 'several', 'many', 'countless']),
  s('liking', 'least', 'most', ['hate', 'dislike', 'tolerate', 'like', 'love']),
  s('quality', 'worst', 'best', ['awful', 'poor', 'fair', 'good', 'excellent']),
  s('difficulty', 'easiest', 'hardest', ['effortless', 'easy', 'tricky', 'hard', 'impossible']),
  s('fullness', 'emptiest', 'fullest', ['empty', 'low', 'half-full', 'full', 'overflowing']),
  s('pain', 'least', 'most', ['fine', 'tender', 'sore', 'painful', 'agonizing']),
  s('animals', 'smallest', 'biggest', ['ant', 'mouse', 'cat', 'horse', 'whale']),
  s('sound', 'quietest', 'loudest', ['silence', 'whisper', 'speech', 'shout', 'thunder']),
  s('travel', 'slowest', 'fastest', ['walking', 'jogging', 'cycling', 'driving', 'flying']),
  s('time of day', 'earliest', 'latest', ['dawn', 'morning', 'noon', 'evening', 'midnight']),
  s('numbers', 'fewest', 'most', ['pair', 'dozen', 'hundred', 'thousand', 'million']),
  s('hardness', 'softest', 'hardest', ['pillow', 'rubber', 'wood', 'steel', 'diamond']),
  s('price', 'cheapest', 'dearest', ['free', 'cheap', 'reasonable', 'expensive', 'extortionate']),
  s('age of things', 'newest', 'oldest', ['new', 'recent', 'old', 'ancient', 'prehistoric']),
  s('people', 'fewest', 'most', ['individual', 'couple', 'group', 'crowd', 'multitude']),
  s('containers', 'smallest', 'biggest', ['teaspoon', 'cup', 'bucket', 'bathtub', 'swimming pool']),
];
