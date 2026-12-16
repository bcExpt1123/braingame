/** True when the browser can read text aloud. */
export function canSpeak(): boolean {
  return typeof window !== 'undefined' && 'speechSynthesis' in window && typeof window.SpeechSynthesisUtterance === 'function';
}

/**
 * Reads `text` aloud and calls `onEnd(true)` once when it is done, or after `fallbackMs` (some browsers
 * never fire `end`). Calls `onEnd(false)` when it could not be spoken (no speech, no voices, an error).
 * Returns a function that stops the speech without calling `onEnd`.
 */
export function speak(text: string, onEnd: (spoken: boolean) => void, fallbackMs: number): () => void {
  let live = true;
  const done = (spoken: boolean) => {
    if (!live) return;
    live = false;
    clearTimeout(timer);
    onEnd(spoken);
  };
  const timer = setTimeout(() => done(true), fallbackMs);
  if (!canSpeak()) {
    queueMicrotask(() => done(false));
    return () => {
      live = false;
      clearTimeout(timer);
    };
  }
  const u = new SpeechSynthesisUtterance(text);
  u.lang = 'en-US';
  u.rate = 0.95;
  u.onend = () => done(true);
  // Errors from our own cancel() are not failures.
  u.onerror = (e) => done(e.error === 'canceled' || e.error === 'interrupted');
  window.speechSynthesis.cancel();
  window.speechSynthesis.speak(u);
  return () => {
    live = false;
    clearTimeout(timer);
    window.speechSynthesis.cancel();
  };
}
