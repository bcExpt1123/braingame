import { NOTES, VOWELS, type Sound, type SyllableSound, type ToneSound } from './sounds';

type AudioCtor = typeof AudioContext;
let ctx: AudioContext | null = null;
let noise: AudioBuffer | null = null;
const live = new Set<AudioScheduledSourceNode>();

export function audioSupported(): boolean {
  return typeof window !== 'undefined' && !!(window.AudioContext ?? (window as unknown as { webkitAudioContext?: AudioCtor }).webkitAudioContext);
}

export function getAudio(): AudioContext | null {
  if (!audioSupported()) return null;
  if (!ctx) {
    const C = window.AudioContext ?? (window as unknown as { webkitAudioContext: AudioCtor }).webkitAudioContext;
    ctx = new C();
  }
  if (ctx.state === 'suspended') void ctx.resume();
  return ctx;
}

function track(n: AudioScheduledSourceNode) {
  live.add(n);
  n.onended = () => live.delete(n);
}

function envelope(a: AudioContext, at: number, dur: number, peak: number, attack = 0.012, release = 0.04): GainNode {
  const g = a.createGain();
  g.gain.setValueAtTime(0, at);
  g.gain.linearRampToValueAtTime(peak, at + attack);
  g.gain.setValueAtTime(peak, Math.max(at + attack, at + dur - release));
  g.gain.linearRampToValueAtTime(0, at + dur);
  return g;
}

function note(a: AudioContext, freq: number, at: number, dur: number) {
  const osc = a.createOscillator();
  osc.type = 'triangle';
  osc.frequency.setValueAtTime(freq, at);
  osc.connect(envelope(a, at, dur, 0.2)).connect(a.destination);
  osc.start(at);
  osc.stop(at + dur + 0.02);
  track(osc);
}

/** flat: one long note; up / down: two notes a fourth apart. */
function playTone(a: AudioContext, s: ToneSound, at: number) {
  const f = NOTES[s.note];
  if (s.contour === 'flat') note(a, f, at, 0.45);
  else {
    const other = f * 2 ** ((s.contour === 'up' ? 5 : -5) / 12);
    note(a, f, at, 0.2);
    note(a, other, at + 0.24, 0.22);
  }
}

function noiseBuffer(a: AudioContext): AudioBuffer {
  if (noise && noise.sampleRate === a.sampleRate) return noise;
  const len = Math.floor(a.sampleRate * 0.5);
  noise = a.createBuffer(1, len, a.sampleRate);
  const d = noise.getChannelData(0);
  for (let i = 0; i < len; i++) d[i] = Math.random() * 2 - 1;
  return noise;
}

/** A consonant noise burst, then a voiced vowel: a buzzy source through two band-pass formant filters. */
function playSyllable(a: AudioContext, s: SyllableSound, at: number) {
  const burst = s.consonant === 'h' ? 0.07 : 0.13;
  const src = a.createBufferSource();
  src.buffer = noiseBuffer(a);
  const filt = a.createBiquadFilter();
  if (s.consonant === 's') {
    filt.type = 'highpass';
    filt.frequency.value = 4500;
  } else if (s.consonant === 'sh') {
    filt.type = 'bandpass';
    filt.frequency.value = 2400;
    filt.Q.value = 2;
  } else {
    filt.type = 'bandpass';
    filt.frequency.value = VOWELS[s.vowel][1];
    filt.Q.value = 1;
  }
  src.connect(filt).connect(envelope(a, at, burst + 0.02, s.consonant === 'h' ? 0.12 : 0.18, 0.01, 0.03)).connect(a.destination);
  src.start(at);
  src.stop(at + burst + 0.05);
  track(src);

  const v0 = at + burst - 0.01;
  const dur = 0.32;
  const osc = a.createOscillator();
  osc.type = 'sawtooth';
  osc.frequency.setValueAtTime(150, v0);
  osc.frequency.linearRampToValueAtTime(125, v0 + dur);
  const out = envelope(a, v0, dur, 0.5, 0.03, 0.08);
  for (const [i, f] of VOWELS[s.vowel].entries()) {
    const bp = a.createBiquadFilter();
    bp.type = 'bandpass';
    bp.frequency.value = f;
    bp.Q.value = 8;
    const g = a.createGain();
    g.gain.value = i === 0 ? 1 : 0.6;
    osc.connect(bp).connect(g).connect(out);
  }
  out.connect(a.destination);
  osc.start(v0);
  osc.stop(v0 + dur + 0.02);
  track(osc);
}

export function playSound(s: Sound): void {
  const a = getAudio();
  if (!a) return;
  const at = a.currentTime + 0.03;
  if (s.kind === 'tone') playTone(a, s, at);
  else playSyllable(a, s, at);
}

export function stopAll(): void {
  for (const n of live) {
    try {
      n.stop();
    } catch {
      /* already stopped */
    }
  }
  live.clear();
}
