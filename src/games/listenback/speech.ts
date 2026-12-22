import { useCallback, useEffect, useRef, useState } from 'react';

export type SpeechStatus = 'checking' | 'ready' | 'none';

/** How long to wait for the browser to list its voices before giving up. */
export const VOICE_WAIT_MS = 2500;

type VoiceLike = Pick<SpeechSynthesisVoice, 'lang' | 'default' | 'localService'>;

/**
 * The voice to speak with: a local US English voice if there is one, then any local English voice,
 * then any English voice, then the browser's default. Local voices start speaking sooner.
 */
export function pickVoice<V extends VoiceLike>(voices: readonly V[]): V | null {
  const en = (v: V) => v.lang.toLowerCase().replace('_', '-').startsWith('en');
  const us = (v: V) => v.lang.toLowerCase().replace('_', '-') === 'en-us';
  return (
    voices.find((v) => us(v) && v.localService) ??
    voices.find((v) => en(v) && v.localService) ??
    voices.find(en) ??
    voices.find((v) => v.default) ??
    voices[0] ??
    null
  );
}

export function hasSpeechApi(): boolean {
  return typeof window !== 'undefined' && 'speechSynthesis' in window && typeof window.SpeechSynthesisUtterance === 'function';
}

/**
 * Speaks words with the browser's speechSynthesis. `status` is 'none' when the API is missing or
 * no voice shows up within VOICE_WAIT_MS (some browsers list voices late, or never).
 */
export function useSpeech() {
  const [status, setStatus] = useState<SpeechStatus>(() => (hasSpeechApi() ? 'checking' : 'none'));
  const voice = useRef<SpeechSynthesisVoice | null>(null);

  useEffect(() => {
    if (!hasSpeechApi()) return;
    const synth = window.speechSynthesis;
    let done = false;
    const check = () => {
      if (done) return;
      const voices = synth.getVoices();
      if (!voices.length) return;
      done = true;
      voice.current = pickVoice(voices);
      setStatus('ready');
    };
    check();
    synth.addEventListener?.('voiceschanged', check);
    const timer = window.setTimeout(() => {
      if (done) return;
      done = true;
      setStatus('none');
    }, VOICE_WAIT_MS);
    return () => {
      done = true;
      synth.removeEventListener?.('voiceschanged', check);
      window.clearTimeout(timer);
      synth.cancel();
    };
  }, []);

  const speak = useCallback((text: string, rate = 1.1) => {
    if (!hasSpeechApi()) return;
    const synth = window.speechSynthesis;
    // Drop anything still queued, so a slow voice never falls behind the trials.
    synth.cancel();
    const u = new SpeechSynthesisUtterance(text);
    if (voice.current) u.voice = voice.current;
    u.lang = voice.current?.lang ?? 'en-US';
    u.rate = rate;
    synth.speak(u);
  }, []);

  const cancel = useCallback(() => {
    if (hasSpeechApi()) window.speechSynthesis.cancel();
  }, []);

  return { status, speak, cancel };
}
