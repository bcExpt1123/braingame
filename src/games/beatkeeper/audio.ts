/** Pad tones: a major chord spread over an octave, so neighbors are easy to tell apart. */
export const PAD_FREQS = [392, 494, 587, 784];

let ctx: AudioContext | null = null;

/** Creates (or wakes) the audio context. Call from a user gesture, such as the Start button. */
export function audio(): AudioContext | null {
  if (typeof window === 'undefined') return null;
  const Ctor = window.AudioContext ?? (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
  if (!Ctor) return null;
  ctx ??= new Ctor();
  if (ctx.state === 'suspended') void ctx.resume();
  return ctx;
}

/** Plays a short tone `delayMs` from now, scheduled on the audio clock for tight timing. */
export function tone(freq: number, delayMs = 0, durMs = 180, gain = 0.25): void {
  const a = audio();
  if (!a) return;
  const t = a.currentTime + delayMs / 1000;
  const osc = a.createOscillator();
  const g = a.createGain();
  osc.type = 'triangle';
  osc.frequency.value = freq;
  g.gain.setValueAtTime(0, t);
  g.gain.linearRampToValueAtTime(gain, t + 0.008);
  g.gain.exponentialRampToValueAtTime(0.001, t + durMs / 1000);
  osc.connect(g).connect(a.destination);
  osc.start(t);
  osc.stop(t + durMs / 1000 + 0.02);
}

/** A soft tick for the count-in. */
export function tick(delayMs = 0): void {
  tone(1500, delayMs, 50, 0.12);
}
