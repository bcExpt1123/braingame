import { ENGLISH_WORDS } from '../typing/content';

/**
 * Short everyday words for Word Span. The Typing list has almost no words of three or four letters,
 * so these fill in the shortest lengths; longer words come from the Typing list.
 */
const SHORT_WORDS = `ant arm art bag bat bed bee box bus cap car cat cow cup day dog dot ear egg elm end eye fan fig fin
fox gem gum hat hen hop hut ice ink jam jar jet jog key kit lab leg lid log map mat mix mop mud net nut oak owl pan pen
pet pie pin pot ram rat red rib rod rug run sea sky sun tag tea tin toe top toy tub van web wig yak zip
bark bead bell bird boat bolt book boot bowl cake calm card cart cave coin cord crab desk dish door dove drum duck dust
farm fern fish flag foam fork frog gate gift goat gold harp hill hive hook horn kite knot lake lamp leaf lime lion mask
mill mint moon moth nest note oven pear pine plum pond rain ring road rock roof rope rose sail salt sand seed ship shoe
silk snow soap sock sofa star swan tent tide tile town tree tusk vase vest wave well wind wing wolf wool yarn`.split(/\s+/);

export const WORD_LENGTHS = [3, 4, 5, 6] as const;

const ALL = [...new Set([...SHORT_WORDS, ...ENGLISH_WORDS].filter((w) => /^[a-z]+$/.test(w)))];

/** Every word of exactly `len` letters. */
export const wordsOfLength = (len: number) => ALL.filter((w) => w.length === len);
