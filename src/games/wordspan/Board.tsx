import { useEffect, useRef, type CSSProperties } from 'react';
import { summarize, type Answer, type Trial } from './engine';
import type { Question } from './settings';

export type Phase = 'idle' | 'fix' | 'flash' | 'mask' | 'respond' | 'feedback' | 'done';

interface Props {
  phase: Phase;
  question: Question;
  trial: Trial | null;
  masks: [string, string];
  picked: string[];
  answers: readonly Answer[];
  last: Answer | null;
  n: number;
  trials: number;
  length: number;
  /** Reports how many letter widths fit across the field, so the gap can be kept on screen. */
  onFieldCh: (ch: number) => void;
  onSame: (same: boolean) => void;
  onPick: (word: string) => void;
}

export function Board({ phase, question, trial, masks, picked, answers, last, n, trials, length, onFieldCh, onSame, onPick }: Props) {
  const fieldRef = useRef<HTMLDivElement>(null);
  const probeRef = useRef<HTMLSpanElement>(null);
  const report = useRef(onFieldCh);
  report.current = onFieldCh;

  // Measure the field in letter widths of its own font, now and whenever it resizes.
  useEffect(() => {
    const field = fieldRef.current;
    const probe = probeRef.current;
    if (!field || !probe) return;
    const measure = () => {
      const ch = probe.getBoundingClientRect().width / 10;
      if (ch > 0) report.current(field.clientWidth / ch);
    };
    measure();
    const ro = new ResizeObserver(measure);
    ro.observe(field);
    return () => ro.disconnect();
  }, []);

  const won = phase === 'done';
  const fb = phase === 'feedback' ? last : null;
  const showWords = phase === 'flash' || !!fb;
  const sum = won ? summarize(answers) : null;

  let prompt;
  if (phase === 'idle') prompt = <>Press <strong>Start</strong>. Keep your eyes on the dot in the middle.</>;
  else if (phase === 'respond') prompt = question === 'same' ? <>Were the two words the <strong>same</strong>?</> : <>Pick the <strong>two words</strong> you saw.</>;
  else if (fb) {
    prompt = fb.correct ? (
      <span className="wsp-ok">Right</span>
    ) : question === 'same' ? (
      <span className="wsp-bad">{fb.left === fb.right ? 'They were the same' : 'They were different'}</span>
    ) : (
      <span className="wsp-bad">{fb.found} of 2 right</span>
    );
  } else if (won && sum) prompt = <span className="wsp-ok">{sum.right} of {sum.trials} right · widest gap read reliably: {sum.reliableGap || '—'}</span>;
  else prompt = <span className="muted">Eyes on the dot…</span>;

  const word = (side: 'left' | 'right') => {
    if (!trial) return null;
    const text = phase === 'mask' ? masks[side === 'left' ? 0 : 1] : showWords ? trial[side] : '';
    if (!text) return null;
    const ok = fb && question === 'which' ? (fb.picked ?? []).includes(trial[side]) : fb?.correct;
    return <span className={`wsp-word is-${side}${fb ? (ok ? ' is-ok' : ' is-bad') : ''}${phase === 'mask' ? ' is-mask' : ''}`}>{text}</span>;
  };

  return (
    <div className={`wsp-board${won ? ' is-won' : ''}`}>
      <div className="wsp-top">
        <span className="qm-chip">
          Flash {Math.min(n, trials)} / {trials}
        </span>
        <span className="qm-chip">Gap {trial?.gap ?? '—'}</span>
      </div>
      <div ref={fieldRef} className="wsp-field" style={{ '--g': trial?.gap ?? 4 } as CSSProperties}>
        <span ref={probeRef} className="wsp-probe" aria-hidden>
          0000000000
        </span>
        {won ? (
          <span className="wsp-span" aria-hidden style={{ '--g': sum?.reliableGap || 2, '--l': length } as CSSProperties} />
        ) : (
          <>
            {word('left')}
            <span className={`wsp-dot${phase === 'flash' || phase === 'mask' ? ' is-on' : ''}`} aria-hidden />
            {word('right')}
          </>
        )}
      </div>
      <p className="wsp-prompt" aria-live="polite">
        {prompt}
      </p>
      {question === 'same' && !won && (
        <div className="wsp-answers">
          <button type="button" className="btn wsp-answer" disabled={phase !== 'respond'} onPointerDown={() => onSame(true)}>
            Same <kbd>S</kbd>
          </button>
          <button type="button" className="btn wsp-answer" disabled={phase !== 'respond'} onPointerDown={() => onSame(false)}>
            Different <kbd>D</kbd>
          </button>
        </div>
      )}
      {question === 'which' && !won && (
        <div className="wsp-options">
          {(trial?.options ?? []).map((w, i) => {
            const shown = fb && (w === fb.left || w === fb.right);
            const wrong = fb && picked.includes(w) && !shown;
            return (
              <button
                key={w}
                type="button"
                className={`wsp-option${picked.includes(w) ? ' is-picked' : ''}${shown ? ' is-shown' : ''}${wrong ? ' is-wrong' : ''}`}
                disabled={phase !== 'respond'}
                onPointerDown={() => onPick(w)}
              >
                <span className="wsp-key">{i + 1}</span>
                {phase === 'respond' || fb ? w : ' '}
              </button>
            );
          })}
        </div>
      )}
      <div className="wsp-strip" aria-hidden>
        {answers.map((a, i) => (
          <span key={i} className={a.correct ? 'is-correct' : 'is-wrong'} style={{ '--i': i, height: `${6 + a.gap / 2}px` } as CSSProperties} />
        ))}
      </div>
    </div>
  );
}
