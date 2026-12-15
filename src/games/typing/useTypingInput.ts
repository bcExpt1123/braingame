import { useEffect, useRef, type CompositionEvent, type FormEvent, type RefObject } from 'react';
import type { InputHandlers } from './Board';
import type { TypingState } from './engine';

const isAscii = (s: string) => /^[\x20-\x7e]*$/.test(s);

/** Pinyin IMEs show syllables split by ' or spaces; those are not typed keys. */
function stripSeparators(value: string, s: TypingState): string {
  return s.lang === 'chinese' ? value.replace(/['\s]/g, '') : value;
}

/** An IME composition in progress: the state before it, and the ASCII letters already taken from it. */
interface Composition {
  snapshot: TypingState;
  fed: string;
}

interface Options {
  /** True while keys should be taken. */
  active: boolean;
  inputRef: RefObject<HTMLInputElement | null>;
  /** The current state (a ref read, so it is never stale). */
  getState: () => TypingState;
  /** Puts back the state from before an IME composition. */
  restore: (s: TypingState) => void;
  /** Types text; `reset` drops half-typed letters first (an IME commit). */
  apply: (text: string, reset?: boolean) => void;
}

/**
 * The typing field's event handlers, shared by solo play and online races.
 *
 * The input is cleared after every keystroke. IME compositions are watched as they grow: plain
 * letters (romaji, pinyin, or a phone keyboard's word) are taken right away; if the IME then turns
 * them into kana or hanzi, the game goes back to where the composition began and takes those.
 *
 * While active, keys pressed outside the field (after a click elsewhere, or Esc) refocus it and
 * are typed, rather than reaching the page's shortcuts: this listener runs in the capture phase.
 */
export function useTypingInput({ active, inputRef, getState, restore, apply }: Options): InputHandlers {
  const comp = useRef<Composition | null>(null);
  const opts = useRef({ active, getState, restore, apply });
  opts.current = { active, getState, restore, apply };

  useEffect(() => {
    if (!active) return;
    const onKey = (e: KeyboardEvent) => {
      const input = inputRef.current;
      if (!input || e.target === input || e.ctrlKey || e.metaKey || e.altKey || e.key.length !== 1) return;
      if ((e.target as HTMLElement | null)?.closest?.('input, select, textarea, [contenteditable="true"]')) return;
      e.preventDefault();
      e.stopPropagation();
      input.focus();
      if (!e.repeat) opts.current.apply(e.key);
    };
    window.addEventListener('keydown', onKey, true);
    return () => window.removeEventListener('keydown', onKey, true);
  }, [active, inputRef]);

  return {
    onInput: (e: FormEvent<HTMLInputElement>) => {
      const { getState, apply } = opts.current;
      const el = e.currentTarget;
      const c = comp.current;
      if (c || (e.nativeEvent as InputEvent).isComposing) {
        if (!c) return;
        const v = stripSeparators(el.value, getState());
        if (!isAscii(v)) return;
        if (v.startsWith(c.fed)) apply(v.slice(c.fed.length));
        c.fed = v;
        return;
      }
      const v = el.value;
      el.value = '';
      apply(v);
    },
    onCompositionStart: () => {
      comp.current = { snapshot: opts.current.getState(), fed: '' };
    },
    onCompositionEnd: (e: CompositionEvent<HTMLInputElement>) => {
      const { getState, restore, apply, active } = opts.current;
      const el = e.currentTarget;
      const c = comp.current;
      comp.current = null;
      const raw = el.value || e.data || '';
      el.value = '';
      if (!c) return apply(raw);
      const v = stripSeparators(raw, getState());
      if (isAscii(v)) {
        if (v.startsWith(c.fed)) apply(v.slice(c.fed.length));
        return;
      }
      if (c.fed && active) restore(c.snapshot);
      apply(raw, true);
    },
  };
}
