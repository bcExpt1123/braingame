/** One thing to type: a letter, a digit, a hanzi or a kana sound. */
export interface Segment {
  /** What is shown, e.g. "a", "中", "きゃ". */
  text: string;
  /** Every accepted way to type it; the first ASCII one is the hint. */
  spellings: string[];
  /** Shown under CJK segments: romaji or pinyin. */
  hint: string;
  /** Keystrokes the segment is worth (length of the hint spelling). */
  keys: number;
}

/** One item in the queue: a key, a word or a sentence. */
export interface Item {
  text: string;
  /** Extra line shown above, e.g. the kanji spelling of a kana word. */
  label?: string;
  segments: Segment[];
  /** Σ segment keys. */
  keys: number;
  /** Romaji / pinyin: letters are taken in either case. */
  caseless: boolean;
  /** Show hints under each segment. */
  hinted: boolean;
}
