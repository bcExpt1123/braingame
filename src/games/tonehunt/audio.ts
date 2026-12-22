/** Tiny Web Audio helpers: every sound in this game is synthesized, nothing is recorded. */

type AudioCtor = typeof AudioContext;
let ctx: AudioContext | null = null;
const live = new Set<OscillatorNode>();

export function audioSupported(): boolean {
  return typeof window !== 'undefined' && !!(window.AudioContext ?? (window as unknown as { webkitAudioContext?: AudioCtor }).webkitAudioContext);
}

/** The shared context, created on first use and resumed if the browser suspended it. */
export function getAudio(): AudioContext | null {
  if (!audioSupported()) return null;
  if (!ctx) {
    const C = window.AudioContext ?? (window as unknown as { webkitAudioContext: AudioCtor }).webkitAudioContext;
    ctx = new C();
  }
  if (ctx.state === 'suspended') void ctx.resume();
  return ctx;
}

/** A soft tone at `freq` Hz from `at` (context seconds) for `durMs`, with short fades so it doesn't click. */
export function playTone(freq: number, at: number, durMs: number, gain = 0.18): void {
  const a = getAudio();
  if (!a) return;
  const osc = a.createOscillator();
  const g = a.createGain();
  osc.type = 'triangle';
  osc.frequency.setValueAtTime(freq, at);
  const end = at + durMs / 1000;
  g.gain.setValueAtTime(0, at);
  g.gain.linearRampToValueAtTime(gain, at + 0.012);
  g.gain.setValueAtTime(gain, Math.max(at + 0.012, end - 0.03));
  g.gain.linearRampToValueAtTime(0, end);
  osc.connect(g).connect(a.destination);
  osc.start(at);
  osc.stop(end + 0.02);
  live.add(osc);
  osc.onended = () => live.delete(osc);
}

/** Stops every scheduled tone (on pause or when leaving the game). */
export function stopAll(): void {
  for (const o of live) {
    try {
      o.stop();
    } catch {
      /* already stopped */
    }
  }
  live.clear();
}

/** Milliseconds on the audio clock (or the page clock when there is no audio). */
export function audioNowMs(): number {
  const a = ctx;
  return a ? a.currentTime * 1000 : performance.now();
}
