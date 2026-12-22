import { useCallback, useEffect, useRef, useState } from 'react';
import type { GameProps } from '../../core/games/types';
import { usePausableClock } from '../../core/session/usePausableClock';
import { Board, secs, type Phase } from './Board';
import { checkTyped, dealStories, makeSum, summarize, wordCount, type StoryRound, type Sum } from './engine';
import type { StoryRecallSettings } from './settings';
import type { FactKind } from './stories';
import './storyrecall.css';

const FEEDBACK_OK_MS = 900;
const FEEDBACK_BAD_MS = 2000;

export interface Given {
  value: string;
  correct: boolean;
}

export function StoryRecallGame({ settings, status, log, setStats, finish }: GameProps<StoryRecallSettings>) {
  const [rounds] = useState<StoryRound[]>(() => dealStories(settings.stories, settings.length));
  const [si, setSi] = useState(0);
  const [qi, setQi] = useState(0);
  const [phase, setPhaseRaw] = useState<Phase>('ready');
  const [answers, setAnswers] = useState<{ kind: FactKind; correct: boolean }[]>([]);
  const [given, setGiven] = useState<Given | null>(null);
  const [readMs, setReadMs] = useState<number[]>([]);
  const [sum, setSum] = useState<Sum>(() => makeSum());
  const [sums, setSums] = useState({ done: 0, right: 0, lastOk: null as boolean | null });
  const [left, setLeft] = useState(0);
  const now = usePausableClock(status);
  const r = useRef({ phase: 'ready' as Phase, si: 0, qi: 0, answers: [] as { kind: FactKind; correct: boolean }[], readStart: 0, delayEnd: 0, deadline: 0, onDeadline: null as null | (() => void), readMs: [] as number[] });

  const setPhase = (p: Phase) => {
    r.current.phase = p;
    setPhaseRaw(p);
  };

  useEffect(() => {
    const s = summarize(answers);
    setStats([
      { key: 'story', label: 'Story', value: `${Math.min(si + 1, rounds.length)}/${rounds.length}` },
      { key: 'right', label: 'Right', value: `${s.right}/${s.questions}` },
      { key: 'read', label: 'Reading', value: readMs.length ? secs(readMs.reduce((a, b) => a + b, 0)) : '—' },
    ]);
  }, [answers, readMs, si, rounds.length, setStats]);

  const startRead = useCallback(() => {
    if (status !== 'running' || r.current.phase !== 'ready') return;
    const round = rounds[r.current.si];
    r.current.readStart = now();
    log('story_started', { n: r.current.si + 1, of: rounds.length, title: round.story.title, words: wordCount(round.story), questions: round.questions.length });
    setPhase('read');
  }, [log, now, rounds, status]);

  const ask = useCallback(
    (q: number) => {
      r.current.qi = q;
      setQi(q);
      setGiven(null);
      setPhase('question');
    },
    [],
  );

  const doneReading = useCallback(() => {
    if (status !== 'running' || r.current.phase !== 'read') return;
    const ms = now() - r.current.readStart;
    r.current.readMs = [...r.current.readMs, ms];
    setReadMs(r.current.readMs);
    log('story_read', { n: r.current.si + 1, ms: Math.round(ms) });
    if (settings.delayS > 0) {
      r.current.delayEnd = now() + settings.delayS * 1000;
      setSum(makeSum());
      setSums({ done: 0, right: 0, lastOk: null });
      setLeft(settings.delayS);
      setPhase('delay');
    } else ask(0);
  }, [ask, log, now, settings.delayS, status]);

  const onSum = useCallback(
    (v: number) => {
      if (status !== 'running' || r.current.phase !== 'delay') return;
      const ok = v === sum.a + sum.b;
      setSums((s) => ({ done: s.done + 1, right: s.right + (ok ? 1 : 0), lastOk: ok }));
      setSum(makeSum());
    },
    [status, sum],
  );

  const next = useCallback(() => {
    const cur = r.current;
    const round = rounds[cur.si];
    if (cur.qi + 1 < round.questions.length) {
      ask(cur.qi + 1);
      return;
    }
    if (cur.si + 1 < rounds.length) {
      cur.si += 1;
      setSi(cur.si);
      setPhase('ready');
      return;
    }
    const s = summarize(cur.answers);
    const totalRead = cur.readMs.reduce((a, b) => a + b, 0);
    setPhase('done');
    log('game_over', { right: s.right, questions: s.questions, readMs: Math.round(totalRead) });
    finish({ result: 'won', stats: { right: s.right, questions: s.questions, accuracy: `${Math.round((s.right / Math.max(1, s.questions)) * 100)}%`, readingS: Math.round(totalRead / 1000) } });
  }, [ask, finish, log, rounds]);

  const submit = useCallback(
    (value: string) => {
      const cur = r.current;
      if (status !== 'running' || cur.phase !== 'question') return;
      const q = rounds[cur.si].questions[cur.qi];
      const correct = settings.answer === 'type' && !q.pickOnly ? checkTyped(value, q.bare) : value === q.answer;
      cur.answers = [...cur.answers, { kind: q.kind, correct }];
      setAnswers(cur.answers);
      setGiven({ value: value.trim(), correct });
      log('answer', { story: cur.si + 1, q: cur.qi + 1, kind: q.kind, question: q.q, given: value.trim(), right: q.answer, correct });
      setPhase('feedback');
      cur.deadline = now() + (correct ? FEEDBACK_OK_MS : FEEDBACK_BAD_MS);
      cur.onDeadline = next;
    },
    [log, next, now, rounds, settings.answer, status],
  );

  // One ticker on the pausable clock: the delay countdown and the feedback pause.
  useEffect(() => {
    if (status !== 'running') return;
    const id = window.setInterval(() => {
      const cur = r.current;
      if (cur.phase === 'delay') {
        const ms = cur.delayEnd - now();
        setLeft(Math.max(0, Math.ceil(ms / 1000)));
        if (ms <= 0) {
          log('delay_over', { s: settings.delayS });
          ask(0);
        }
      } else if (cur.onDeadline && now() >= cur.deadline) {
        const fn = cur.onDeadline;
        cur.onDeadline = null;
        fn();
      }
    }, 50);
    return () => window.clearInterval(id);
  }, [ask, log, now, settings.delayS, status]);

  const skipFeedback = useCallback(() => {
    const cur = r.current;
    if (status !== 'running' || cur.phase !== 'feedback' || !cur.onDeadline) return;
    const fn = cur.onDeadline;
    cur.onDeadline = null;
    fn();
  }, [status]);

  useEffect(() => {
    if (status !== 'running') return;
    const onKey = (e: KeyboardEvent) => {
      if (e.repeat || e.ctrlKey || e.metaKey || e.altKey) return;
      if (e.target instanceof Element && e.target.closest('input, select, textarea')) return;
      const ph = r.current.phase;
      if (e.key === 'Enter') {
        if (e.target instanceof Element && e.target.closest('.sr-board button')) return;
        e.preventDefault();
        if (ph === 'ready') startRead();
        else if (ph === 'read') doneReading();
        else if (ph === 'feedback') skipFeedback();
        return;
      }
      const k = Number(e.key);
      if (!Number.isInteger(k) || k < 1) return;
      if (ph === 'delay' && k <= sum.options.length) {
        e.preventDefault();
        onSum(sum.options[k - 1]);
      } else if (ph === 'question') {
        const q = rounds[r.current.si].questions[r.current.qi];
        if ((settings.answer === 'pick' || q.pickOnly) && k <= q.options.length) {
          e.preventDefault();
          submit(q.options[k - 1]);
        }
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [status, startRead, doneReading, skipFeedback, onSum, submit, sum, rounds, settings.answer]);

  const round = rounds[si];
  return (
    <Board
      phase={phase}
      round={round}
      si={si}
      stories={rounds.length}
      qi={qi}
      answer={settings.answer}
      given={given}
      answers={answers}
      readMs={readMs}
      sum={sum}
      sums={sums}
      left={left}
      total={settings.delayS}
      started={status !== 'idle'}
      paused={status === 'paused'}
      rounds={rounds}
      onStart={startRead}
      onDone={doneReading}
      onSum={onSum}
      onAnswer={submit}
      onNext={skipFeedback}
    />
  );
}
