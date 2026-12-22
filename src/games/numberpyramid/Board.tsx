import { useEffect, useRef, useState, type CSSProperties, type FormEvent } from 'react';
import { itemLength, summarize, type Row, type RowAnswer } from './engine';
import type { Content } from './settings';

export type Phase = 'idle' | 'fix' | 'flash' | 'mask' | 'answer' | 'feedback' | 'between' | 'done';

interface Props {
  phase: Phase;
  content: Content;
  pyramid: Row[];
  rows: number;
  pi: number;
  pyramids: number;
  ri: number;
  masks: [string, string];
  answers: RowAnswer[];
  paused: boolean;
  onFieldCh: (ch: number) => void;
  onSubmit: (left: string, right: string) => void;
  onNext: () => void;
}

function Answer({ content, onSubmit }: { content: Content; onSubmit: (l: string, r: string) => void }) {
  const [left, setLeft] = useState('');
  const [right, setRight] = useState('');
  const leftRef = useRef<HTMLInputElement>(null);
  const rightRef = useRef<HTMLInputElement>(null);
  const len = itemLength(content);
  useEffect(() => leftRef.current?.focus({ preventScroll: true }), []);
  const submit = (e: FormEvent) => {
    e.preventDefault();
    onSubmit(left, right);
  };
  const mode = content === 'letters' ? 'text' : 'numeric';
  return (
    <form className="np-answer" onSubmit={submit}>
      <label>
        <span className="muted small">Left end</span>
        <input
          ref={leftRef}
          value={left}
          inputMode={mode}
          maxLength={len}
          autoComplete="off"
          autoCapitalize="characters"
          onChange={(e) => {
            const v = e.target.value.replace(/\s/g, '');
            setLeft(v);
            if (v.length >= len) rightRef.current?.focus();
          }}
        />
      </label>
      <label>
        <span className="muted small">Right end</span>
        <input
          ref={rightRef}
          value={right}
          inputMode={mode}
          maxLength={len}
          autoComplete="off"
          autoCapitalize="characters"
          onKeyDown={(e) => {
            if (e.key === 'Backspace' && !right) leftRef.current?.focus();
          }}
          onChange={(e) => setRight(e.target.value.replace(/\s/g, ''))}
        />
      </label>
      <button type="submit" className="btn primary">
        Enter
      </button>
    </form>
  );
}

export function Board({ phase, content, pyramid, rows, pi, pyramids, ri, masks, answers, paused, onFieldCh, onSubmit, onNext }: Props) {
  const fieldRef = useRef<HTMLDivElement>(null);
  const probeRef = useRef<HTMLSpanElement>(null);
  const report = useRef(onFieldCh);
  report.current = onFieldCh;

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
  const row = pyramid[ri];
  const last = answers[answers.length - 1];
  const fb = phase === 'feedback' ? last : null;
  const mine = answers.filter((a) => a.pyramid === pi);
  const s = summarize(won ? answers : mine);
  const active = phase === 'fix' || phase === 'flash' || phase === 'mask' || phase === 'answer' || phase === 'feedback';

  const end = (side: 'left' | 'right') => {
    if (!row) return null;
    let text = '';
    let cls = '';
    if (phase === 'flash') text = row[side];
    else if (phase === 'mask') text = masks[side === 'left' ? 0 : 1];
    else if (fb) {
      text = row[side];
      cls = (side === 'left' ? fb.leftOk : fb.rightOk) ? ' is-ok' : ' is-bad';
    }
    if (!text) return null;
    return <span className={`np-end is-${side}${phase === 'mask' ? ' is-mask' : ''}${cls}`}>{text}</span>;
  };

  return (
    <div className={`np-board${won ? ' is-won' : ''}`}>
      <div className="np-top">
        <span className="qm-chip">
          Pyramid {Math.min(pi + 1, pyramids)}/{pyramids}
        </span>
        {active && (
          <span className="qm-chip">
            Row {ri + 1}/{rows}
          </span>
        )}
      </div>
      <div ref={fieldRef} className={`np-field${paused ? ' is-paused' : ''}`} style={{ '--rows': rows } as CSSProperties}>
        <span ref={probeRef} className="np-probe" aria-hidden>
          0000000000
        </span>
        <span className="np-spine" aria-hidden />
        {Array.from({ length: rows }, (_, i) => {
          const a = answers.find((x) => x.pyramid === pi && x.row === i);
          const done = a && !(fb && i === ri);
          return (
            <div key={i} className={`np-row${i === ri && active ? ' is-current' : ''}`} style={{ '--g': pyramid[i]?.gap ?? 2, '--i': i } as CSSProperties}>
              <span className={`np-dot${done ? (a.leftOk && a.rightOk ? ' is-both' : a.leftOk || a.rightOk ? ' is-one' : ' is-none') : ''}`} aria-hidden />
              {i === ri && active && (
                <>
                  {end('left')}
                  {end('right')}
                </>
              )}
              {won && pyramid[i] && (
                <>
                  <span className="np-end is-left is-recap">{pyramid[i].left}</span>
                  <span className="np-end is-right is-recap">{pyramid[i].right}</span>
                </>
              )}
            </div>
          );
        })}
      </div>
      <div className="np-under">
        {phase === 'idle' && <p>Press <strong>Start</strong>. Look only at the dots down the middle; each row flashes its two ends once.</p>}
        {(phase === 'fix' || phase === 'flash' || phase === 'mask') && <p className="muted">Eyes on the dot…</p>}
        {phase === 'answer' && <Answer key={`${pi}-${ri}`} content={content} onSubmit={onSubmit} />}
        {fb && (
          <p className={fb.leftOk && fb.rightOk ? 'np-ok' : 'np-bad'} aria-live="polite">
            {fb.leftOk && fb.rightOk ? 'Both ends right' : `Left ${fb.leftOk ? '✓' : `✗ (${fb.left})`} · right ${fb.rightOk ? '✓' : `✗ (${fb.right})`}`}
          </p>
        )}
        {phase === 'between' && (
          <div className="np-between">
            <p>
              Pyramid {pi + 1} done: <strong>{s.ends}</strong> of {s.rows * 2} ends · widest row with both ends: <strong>{s.widestBoth || '—'}</strong>
            </p>
            <button type="button" className="btn primary" onClick={onNext}>
              Next pyramid (Enter)
            </button>
          </div>
        )}
        {won && (
          <p className="np-ok">
            {s.ends} of {s.rows * 2} ends · {s.bothRows} rows with both · widest with both ends: {s.widestBoth || '—'} letter widths
          </p>
        )}
      </div>
    </div>
  );
}
