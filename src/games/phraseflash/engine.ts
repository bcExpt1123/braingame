import { shuffle, type Rng } from '../../core/utils/random';
import { lookalikesOf, MAX_WORDS, MIN_WORDS, PHRASES } from './phrases';
import { ADAPTIVE_START_MS, MAX_FLASH_MS, MIN_FLASH_MS, type AnswerMode, type PhraseFlashSettings } from './settings';

// ---------- words ----------

export const splitWords = (s: string) => s.trim().split(/\s+/).filter(Boolean);
/** Lower case, letters and digits only: how typed words are compared. */
export const normWord = (w: string) => w.toLowerCase().replace(/[^\p{L}\p{N}]/gu, '');
export const normPhrase = (s: string) => splitWords(s).map(normWord).filter(Boolean).join(' ');

const VOWELS = 'aeiou';

/** Keeps the capital of the first letter when a word is replaced. */
function matchCase(model: string, w: string): string {
  return model[0] && model[0] !== model[0].toLowerCase() ? w[0].toUpperCase() + w.slice(1) : w;
}

/**
 * Words a few letters away from `word`: two neighboring inner letters swapped (the first and last
 * letters stay), or one vowel changed. Words of three letters or fewer are left alone: a changed
 * "the" or "a" is too easy to spot, and the short words that matter have lookalikes instead.
 */
export function letterTweaks(word: string): string[] {
  const out = new Set<string>();
  if (word.length <= 3) return [];
  for (let i = 1; i + 2 < word.length; i++) {
    if (word[i].toLowerCase() === word[i + 1].toLowerCase()) continue;
    out.add(word.slice(0, i) + word[i + 1] + word[i] + word.slice(i + 2));
  }
  for (let i = 0; i < word.length; i++) {
    const c = word[i].toLowerCase();
    if (!VOWELS.includes(c)) continue;
    for (const v of VOWELS) {
      if (v === c) continue;
      const r = word[i] === c ? v : v.toUpperCase();
      out.add(word.slice(0, i) + r + word.slice(i + 1));
    }
  }
  out.delete(word);
  return [...out];
}

export interface Distractor {
  text: string;
  /** Word position changed (−1 for two words swapped round). */
  at: number;
  kind: 'lookalike' | 'letters' | 'order';
}

/** Every wrong choice we can make from `phrase`, each one word or a few letters away. */
export function distractorCandidates(phrase: string): Distractor[] {
  const words = splitWords(phrase);
  const out: Distractor[] = [];
  words.forEach((w, i) => {
    const bare = w.replace(/[^\p{L}]/gu, '');
    const replaceAt = (x: string) => [...words.slice(0, i), w.replace(bare, x), ...words.slice(i + 1)].join(' ');
    for (const l of lookalikesOf(bare)) out.push({ text: replaceAt(matchCase(bare, l)), at: i, kind: 'lookalike' });
    for (const t of letterTweaks(bare)) out.push({ text: replaceAt(t), at: i, kind: 'letters' });
  });
  for (let i = 0; i + 1 < words.length; i++) {
    if (normWord(words[i]) === normWord(words[i + 1])) continue;
    const sw = [...words];
    [sw[i], sw[i + 1]] = [sw[i + 1], sw[i]];
    out.push({ text: sw.join(' '), at: -1, kind: 'order' });
  }
  const target = normPhrase(phrase);
  const seen = new Set<string>();
  return out.filter((d) => {
    const k = normPhrase(d.text);
    if (k === target || seen.has(k)) return false;
    seen.add(k);
    return true;
  });
}

/**
 * Picks `count` wrong choices. Real lookalike words come first, then swapped words and changed
 * letters; each choice changes a different word where it can, so no single word gives the answer away.
 */
export function pickDistractors(phrase: string, count = 3, rng: Rng = Math.random): string[] {
  const all = distractorCandidates(phrase);
  const rank = { lookalike: 0, order: 1, letters: 1 } as const;
  const ordered = shuffle(all, rng).sort((a, b) => rank[a.kind] - rank[b.kind]);
  const picked: Distractor[] = [];
  const usedAt = new Set<number>();
  for (const d of ordered) {
    if (picked.length >= count) break;
    if (usedAt.has(d.at)) continue;
    picked.push(d);
    usedAt.add(d.at);
  }
  for (const d of ordered) {
    if (picked.length >= count) break;
    if (!picked.includes(d)) picked.push(d);
  }
  return picked.map((d) => d.text);
}

/** How many words of `target` were typed, in order (longest common subsequence of words). */
export function wordsMatched(typed: string, target: string): number {
  const a = splitWords(typed).map(normWord).filter(Boolean);
  const b = splitWords(target).map(normWord).filter(Boolean);
  const dp = Array.from({ length: a.length + 1 }, () => new Array<number>(b.length + 1).fill(0));
  for (let i = 1; i <= a.length; i++)
    for (let j = 1; j <= b.length; j++) dp[i][j] = a[i - 1] === b[j - 1] ? dp[i - 1][j - 1] + 1 : Math.max(dp[i - 1][j], dp[i][j - 1]);
  return dp[a.length][b.length];
}

// ---------- scoring of a trial ----------

/** Points per word read right: 10 at 500 ms, more at shorter flashes (×√(500 ÷ flash)). */
export const pointsPerWord = (flashMs: number) => 10 * Math.sqrt(500 / Math.max(MIN_FLASH_MS, flashMs));
export const trialPoints = (wordsRight: number, flashMs: number) => Math.round(wordsRight * pointsPerWord(flashMs));

// ---------- adaptive difficulty ----------

export interface Level {
  length: number;
  flashMs: number;
  /** Right answers in a row at this length. */
  streak: number;
}

/** Right answers in a row needed for a longer phrase. */
export const STREAK_TO_GROW = 2;
export const FLASH_DOWN = 0.85;
export const FLASH_UP = 1.2;

/**
 * Right: the flash gets 15% shorter (adaptive only), and two right in a row add a word.
 * Wrong: the flash gets 20% longer (adaptive only) and the phrase loses a word.
 */
export function adapt(level: Level, correct: boolean, adaptiveFlash: boolean): Level {
  const round10 = (x: number) => Math.round(x / 10) * 10;
  if (correct) {
    const streak = level.streak + 1;
    const grow = streak >= STREAK_TO_GROW && level.length < MAX_WORDS;
    return {
      length: grow ? level.length + 1 : level.length,
      flashMs: adaptiveFlash ? Math.max(MIN_FLASH_MS, round10(level.flashMs * FLASH_DOWN)) : level.flashMs,
      streak: grow || level.length >= MAX_WORDS ? 0 : streak,
    };
  }
  return {
    length: Math.max(MIN_WORDS, level.length - 1),
    flashMs: adaptiveFlash ? Math.min(MAX_FLASH_MS, round10(level.flashMs * FLASH_UP)) : level.flashMs,
    streak: 0,
  };
}

// ---------- game ----------

export interface Trial {
  phrase: string;
  words: number;
  flashMs: number;
  /** Pick mode: four choices, one right. */
  options: string[];
  answer: number;
}

export interface TrialRecord {
  phrase: string;
  words: number;
  flashMs: number;
  /** How long the phrase was really on screen. */
  shownMs: number;
  response: string;
  correct: boolean;
  wordsRight: number;
  points: number;
  rtMs: number;
}

export interface PhraseFlashState {
  mode: AnswerMode;
  adaptiveFlash: boolean;
  total: number;
  level: Level;
  trial: Trial | null;
  records: TrialRecord[];
  used: string[];
}

export function newTrial(s: Pick<PhraseFlashState, 'level' | 'used' | 'mode'>, rng: Rng = Math.random): Trial {
  const pool = PHRASES[s.level.length] ?? PHRASES[MIN_WORDS];
  const fresh = pool.filter((p) => !s.used.includes(p));
  const phrase = shuffle(fresh.length ? fresh : pool, rng)[0];
  let options: string[] = [];
  let answer = -1;
  if (s.mode === 'pick') {
    options = shuffle([phrase, ...pickDistractors(phrase, 3, rng)], rng);
    answer = options.indexOf(phrase);
  }
  return { phrase, words: splitWords(phrase).length, flashMs: s.level.flashMs, options, answer };
}

export function createGame(settings: PhraseFlashSettings, rng: Rng = Math.random): PhraseFlashState {
  const adaptiveFlash = settings.flashMs === 0;
  const base = {
    mode: settings.answer,
    adaptiveFlash,
    total: settings.trials,
    level: { length: settings.startLength, flashMs: adaptiveFlash ? ADAPTIVE_START_MS : settings.flashMs, streak: 0 },
    records: [] as TrialRecord[],
    used: [] as string[],
  };
  const trial = newTrial(base, rng);
  return { ...base, trial, used: [trial.phrase] };
}

/** Swaps the current trial for a new phrase at the same level (after a pause). */
export function redeal(s: PhraseFlashState, rng: Rng = Math.random): PhraseFlashState {
  if (!s.trial) return s;
  const trial = newTrial(s, rng);
  return { ...s, trial, used: [...s.used, trial.phrase] };
}

export const isOver = (s: PhraseFlashState) => s.records.length >= s.total;

/**
 * Answers the current trial: an option index in pick mode, or the typed text in type mode.
 * Then adapts the level and deals the next trial (null once the game is over).
 */
export function respond(
  s: PhraseFlashState,
  response: number | string,
  shownMs: number,
  rtMs: number,
  rng: Rng = Math.random,
): { state: PhraseFlashState; record?: TrialRecord } {
  const t = s.trial;
  if (!t || isOver(s)) return { state: s };
  let correct: boolean;
  let wordsRight: number;
  let text: string;
  if (s.mode === 'pick') {
    if (typeof response !== 'number' || !Number.isInteger(response) || response < 0 || response >= t.options.length) return { state: s };
    correct = response === t.answer;
    wordsRight = correct ? t.words : 0;
    text = t.options[response];
  } else {
    if (typeof response !== 'string') return { state: s };
    text = response.trim();
    wordsRight = wordsMatched(text, t.phrase);
    correct = normPhrase(text) === normPhrase(t.phrase);
  }
  const record: TrialRecord = {
    phrase: t.phrase,
    words: t.words,
    flashMs: t.flashMs,
    shownMs: Math.round(shownMs),
    response: text,
    correct,
    wordsRight,
    points: trialPoints(wordsRight, t.flashMs),
    rtMs: Math.max(0, Math.round(rtMs)),
  };
  const records = [...s.records, record];
  const level = adapt(s.level, correct, s.adaptiveFlash);
  const next: PhraseFlashState = { ...s, records, level, trial: null };
  if (records.length >= s.total) return { state: next, record };
  const trial = newTrial(next, rng);
  return { state: { ...next, trial, used: [...s.used, trial.phrase] }, record };
}

export interface PhraseFlashSummary {
  trials: number;
  correct: number;
  accuracy: number;
  wordsRight: number;
  points: number;
  /** Most words in a phrase read fully right. */
  longest: number;
  /** Shortest flash of a phrase read fully right (0 if none). */
  fastestMs: number;
}

export function summarize(records: TrialRecord[]): PhraseFlashSummary {
  const right = records.filter((r) => r.correct);
  return {
    trials: records.length,
    correct: right.length,
    accuracy: records.length ? Math.round((right.length / records.length) * 100) : 0,
    wordsRight: records.reduce((s, r) => s + r.wordsRight, 0),
    points: records.reduce((s, r) => s + r.points, 0),
    longest: right.reduce((m, r) => Math.max(m, r.words), 0),
    fastestMs: right.length ? Math.min(...right.map((r) => r.flashMs)) : 0,
  };
}
