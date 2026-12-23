import { useCallback, useEffect, useRef, useState } from 'react';
import type { GameProps } from '../../core/games/types';
import { usePausableClock } from '../../core/session/usePausableClock';
import { Board, type Phase } from './Board';
import { easySum, makeList, matchRecall, summarize, type TryResult } from './engine';
import type { WordListSettings } from './settings';
import './wordlist.css';

/** Blank between words while studying. */
const GAP_MS = 250;
/** Length of the distracting sums. */
export const DELAY_MS = 20000;
const TICK_MS = 30;

export function WordListGame({ settings, status, log, setStats, finish }: GameProps<WordListSettings>) {
  const [list] = useState(() => makeList(settings.length, settings.kind));
  const [phase, setPhase] = useState<Phase>('hold');
  const [index, setIndex] = useState(0);
  const [sum, setSum] = useState(() => easySum());
  const [delayLeft, setDelayLeft] = useState(DELAY_MS);
  const [sums, setSums] = useState({ right: 0, done: 0 });
  const [recalled, setRecalled] = useState<string[]>([]);
  const [intrusions, setIntrusions] = useState<string[]>([]);
  const [note, setNote] = useState('');
  const [tries, setTries] = useState<TryResult[]>([]);
  const now = usePausableClock(status);
  const r = useRef({ phase: 'hold' as Phase, index: 0, phaseStart: 0, sum, recalled: [] as string[], intrusions: [] as string[], repeats: 0, typos: 0, tries: [] as TryResult[], logged: false });
  const statusRef = useRef(status);
  statusRef.current = status;

  const goTo = useCallback(
    (p: Phase) => {
      r.current.phase = p;
      r.current.phaseStart = now();
      setPhase(p);
    },
    [now],
  );

  const startTry = useCallback(() => {
    const cur = r.current;
    cur.index = 0;
    cur.recalled = [];
    cur.intrusions = [];
    cur.repeats = 0;
    cur.typos = 0;
    setIndex(0);
    setRecalled([]);
    setIntrusions([]);
    setNote('');
    goTo('study');
  }, [goTo]);

  useEffect(() => {
    const cur = r.current;
    if (status === 'running' && cur.phase === 'hold') {
      if (!cur.logged) {
        cur.logged = true;
        log('list', { length: settings.length, kind: settings.kind, wordMs: settings.wordMs, delay: settings.delay, words: list.join(', ') });
      }
      startTry();
    }
  }, [status, log, list, startTry, settings.length, settings.kind, settings.wordMs, settings.delay]);

  const toRecall = useCallback(() => {
    goTo('recall');
  }, [goTo]);

  useEffect(() => {
    if (status !== 'running' || (phase !== 'study' && phase !== 'gap' && phase !== 'delay')) return;
    const id = window.setInterval(() => {
      const cur = r.current;
      const t = now() - cur.phaseStart;
      if (cur.phase === 'study' && t >= settings.wordMs) goTo('gap');
      else if (cur.phase === 'gap' && t >= GAP_MS) {
        if (cur.index + 1 < list.length) {
          cur.index++;
          setIndex(cur.index);
          goTo('study');
        } else if (settings.delay) {
          setSums({ right: 0, done: 0 });
          cur.sum = easySum();
          setSum(cur.sum);
          setDelayLeft(DELAY_MS);
          goTo('delay');
        } else toRecall();
      } else if (cur.phase === 'delay') {
        setDelayLeft(Math.max(0, DELAY_MS - t));
        if (t >= DELAY_MS) toRecall();
      }
    }, TICK_MS);
    return () => window.clearInterval(id);
  }, [status, phase, now, goTo, toRecall, list.length, settings.wordMs, settings.delay]);

  const onSum = useCallback((yes: boolean) => {
    const cur = r.current;
    if (statusRef.current !== 'running' || cur.phase !== 'delay') return;
    const right = yes === cur.sum.correct;
    setSums((s) => ({ right: s.right + (right ? 1 : 0), done: s.done + 1 }));
    cur.sum = easySum();
    setSum(cur.sum);
  }, []);

  const onWord = useCallback(
    (typed: string) => {
      const cur = r.current;
      if (statusRef.current !== 'running' || cur.phase !== 'recall') return;
      const m = matchRecall(typed, list, new Set(cur.recalled));
      if (m.kind === 'empty') return;
      if (m.kind === 'hit') {
        cur.recalled = [...cur.recalled, m.word];
        if (m.typo) cur.typos++;
        setRecalled(cur.recalled);
        setNote(m.typo ? `✓ ${m.word} (typo forgiven)` : `✓ ${m.word}`);
      } else if (m.kind === 'repeat') {
        cur.repeats++;
        setNote(`You already have ${m.word}`);
      } else {
        cur.intrusions = [...cur.intrusions, m.typed];
        setIntrusions(cur.intrusions);
        setNote(`✗ ${m.typed} wasn’t on the list`);
      }
      log('recall', { try: cur.tries.length + 1, typed: typed.trim(), kind: m.kind, word: 'word' in m ? m.word : null, typo: m.kind === 'hit' && m.typo });
    },
    [list, log],
  );

  const onDone = useCallback(() => {
    const cur = r.current;
    if (statusRef.current !== 'running' || cur.phase !== 'recall') return;
    const res: TryResult = { recalled: cur.recalled, intrusions: cur.intrusions, repeats: cur.repeats, typos: cur.typos };
    cur.tries = [...cur.tries, res];
    setTries(cur.tries);
    log('try_done', { try: cur.tries.length, recalled: res.recalled.length, length: list.length, intrusions: res.intrusions.length, missed: list.filter((w) => !res.recalled.includes(w)).join(', ') });
    goTo('review');
  }, [goTo, list, log]);

  const onNext = useCallback(() => {
    const cur = r.current;
    if (statusRef.current !== 'running' || cur.phase !== 'review') return;
    if (cur.tries.length >= settings.tries) {
      goTo('done');
      const s = summarize(list, cur.tries);
      log('results', { perTry: s.perTry.join(' → '), parts: s.parts.map((p) => `${p.label.toLowerCase()} ${p.pct}%`).join(', ') });
      finish({ result: 'won', stats: { recalled: s.recalled, intrusions: s.intrusions, perTry: s.perTry.join(' → '), best: `${s.best}/${list.length}`, start: `${s.parts[0].pct}%`, middle: `${s.parts[1].pct}%`, end: `${s.parts[2].pct}%` } });
      return;
    }
    startTry();
  }, [finish, goTo, list, log, settings.tries, startTry]);

  useEffect(() => {
    if (status !== 'running') return;
    const onKey = (e: KeyboardEvent) => {
      if (e.repeat || e.ctrlKey || e.metaKey || e.altKey) return;
      const cur = r.current;
      if (cur.phase === 'delay' && (e.key === 'ArrowLeft' || e.key === 'ArrowRight')) {
        e.preventDefault();
        onSum(e.key === 'ArrowRight');
      } else if (cur.phase === 'review' && e.key === 'Enter' && !(e.target as HTMLElement | null)?.closest('button, input')) {
        e.preventDefault();
        onNext();
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [status, onSum, onNext]);

  useEffect(() => {
    const done = tries.length;
    setStats([
      { key: 'try', label: 'Try', value: `${Math.min(done + (phase === 'review' || phase === 'done' ? 0 : 1), settings.tries)}/${settings.tries}` },
      { key: 'words', label: 'Words', value: phase === 'recall' ? recalled.length : done ? tries[done - 1].recalled.length : '—' },
      { key: 'best', label: 'Best', value: done ? Math.max(...tries.map((t) => t.recalled.length)) : '—' },
    ]);
  }, [tries, phase, recalled, settings.tries, setStats]);

  return (
    <Board
      list={list}
      phase={phase}
      index={index}
      tryNo={tries.length + (phase === 'review' || phase === 'done' ? 0 : 1)}
      tries={settings.tries}
      sum={phase === 'delay' ? sum : null}
      delayLeft={delayLeft}
      sumsRight={sums.right}
      sumsDone={sums.done}
      recalled={recalled}
      intrusions={intrusions}
      note={note}
      last={tries[tries.length - 1] ?? null}
      summary={phase === 'done' ? summarize(list, tries) : null}
      onSum={onSum}
      onWord={onWord}
      onDone={onDone}
      onNext={onNext}
    />
  );
}
