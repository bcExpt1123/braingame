import type { Line } from './conversations';

export function speechSupported(): boolean {
  return typeof window !== 'undefined' && 'speechSynthesis' in window && typeof window.SpeechSynthesisUtterance === 'function';
}

/** Two different English voices if the device has them; otherwise the same voice at two pitches. */
function voicesFor(): [SpeechSynthesisVoice | null, SpeechSynthesisVoice | null] {
  const all = window.speechSynthesis.getVoices().filter((v) => /^en\b/i.test(v.lang));
  if (all.length === 0) return [null, null];
  const local = all.filter((v) => v.localService);
  const pool = local.length >= 2 ? local : all;
  return [pool[0], pool.find((v) => v.name !== pool[0].name) ?? pool[0]];
}

const PITCH: [number, number] = [1.15, 0.85];
const RATE = 0.95;

/**
 * Speaks lines one after another from `from`. Calls `onLine` as each line starts and `onEnd`
 * after the last. Returns a stop function; once stopped, no more callbacks fire.
 */
export function speakLines(lines: readonly Line[], from: number, onLine: (i: number) => void, onEnd: () => void): () => void {
  const synth = window.speechSynthesis;
  let live = true;
  synth.cancel();
  const [a, b] = voicesFor();
  const sameVoice = a === b;
  lines.forEach((line, i) => {
    if (i < from) return;
    const u = new SpeechSynthesisUtterance(line.text);
    const voice = line.who === 0 ? a : b;
    if (voice) {
      u.voice = voice;
      u.lang = voice.lang;
    } else u.lang = 'en';
    // With one voice, pitch alone tells the speakers apart; with two, a smaller nudge.
    u.pitch = sameVoice ? PITCH[line.who] : 1 + (PITCH[line.who] - 1) / 2;
    u.rate = RATE;
    u.onstart = () => live && onLine(i);
    if (i === lines.length - 1) {
      u.onend = () => live && onEnd();
      u.onerror = () => live && onEnd();
    }
    synth.speak(u);
  });
  return () => {
    live = false;
    synth.cancel();
  };
}

/** Voices load asynchronously in some browsers; this asks for them early. */
export function warmUpVoices(): void {
  if (speechSupported()) window.speechSynthesis.getVoices();
}
