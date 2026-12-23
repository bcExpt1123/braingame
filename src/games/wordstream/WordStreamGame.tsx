import { useCallback, useEffect, useRef, useState } from 'react';
import type { GameProps } from '../../core/games/types';
import { usePausableClock } from '../../core/session/usePausableClock';
import { Board, type Phase } from './Board';
import { buildTimeline, chunkAt, chunkText, createGame, currentPassage, finishPassage, isOver, pick, summarize, type Chunk, type StreamState, type Timeline } from './engine';
import type { WordStreamSettings } from './settings';
import './wordstream.css';

/** Time the first chunk shows dimmed before the stream starts, so the eyes can settle on the spot. */
export const LEAD_MS = 1000;

export function WordStreamGame({ settings, status, log, setStats, finish }: GameProps<WordStreamSettings>) {
  const [state, setState] = useState(() => createGame(settings));
  const [phase, setPhase] = useState<Phase>('ready');
  const [chunks, setChunks] = useState<Chunk[]>([]);
  /** Chunk on screen; -1 during the lead-in (the first chunk shows dimmed). */
  const [index, setIndex] = useState(-1);
  const [last, setLast] = useState<{ picked: number; correct: boolean } | null>(null);
  /** Shown on the next passage's ready card: how the speed changed. */
  const [change, setChange] = useState<{ from: number; to: number; right: number; of: number } | null>(null);
  const stateRef = useRef<StreamState>(state);
  const phaseRef = useRef<Phase>('ready');
  const statusRef = useRef(status);
  statusRef.current = status;
  const now = usePausableClock(status);
  const timeline = useRef<Timeline | null>(null);
  const streamStart = useRef(0);
  const qStart = useRef(0);

  const goTo = useCallback((p: Phase) => {
    phaseRef.current = p;
    setPhase(p);
  }, []);

  useEffect(() => {
    const s = summarize(state.results);
    const p = currentPassage(state);
    const n = Math.min(state.results.length + 1, state.passages.length);
    setStats([
      { key: 'passage', label: 'Passage', value: `${n}/${state.passages.length}` },
      { key: 'speed', label: 'Speed', value: isOver(state) ? `${s.wpm} wpm avg` : `${state.wpm} wpm` },
      { key: 'right', label: 'Right', value: s.right + state.picks.filter((pk, i) => p?.questions[i]?.answer === pk).length },
    ]);
  }, [state, setStats]);

  const startStream = useCallback(() => {
    if (statusRef.current !== 'running' || phaseRef.current !== 'ready') return;
    const s = stateRef.current;
    const p = currentPassage(s);
    if (!p) return;
    const ch = chunkText(p.text, settings.chunk);
    const tl = buildTimeline(ch, s.wpm);
    timeline.current = tl;
    setChunks(ch);
    setIndex(-1);
    setChange(null);
    streamStart.current = now() + LEAD_MS;
    log('passage_started', { n: s.results.length + 1, of: s.passages.length, title: p.title, words: tl.words, chunks: ch.length, wpm: s.wpm, chunk: settings.chunk });
    goTo('stream');
  }, [goTo, log, now, settings.chunk]);

  // The stream: follow the pausable clock frame by frame. The chunk text is swapped in place, with no blank frame.
  useEffect(() => {
    if (phase !== 'stream' || status !== 'running') return;
    let raf = 0;
    let shown = Number.NaN;
    const tick = () => {
      const tl = timeline.current;
      if (!tl) return;
      const ms = now() - streamStart.current;
      const i = ms < 0 ? -1 : chunkAt(tl, ms);
      if (i >= tl.starts.length) {
        const s = stateRef.current;
        log('passage_read', { n: s.results.length + 1, ms: Math.round(tl.totalMs), wpm: s.wpm });
        qStart.current = now();
        goTo('question');
        return;
      }
      if (i !== shown) {
        shown = i;
        setIndex(i);
      }
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [phase, status, now, log, goTo]);

  const onAnswer = useCallback(
    (option: number) => {
      if (statusRef.current !== 'running' || phaseRef.current !== 'question') return;
      const prev = stateRef.current;
      const p = currentPassage(prev);
      if (!p) return;
      const qi = prev.picks.length;
      const r = pick(prev, option);
      if (r.correct === undefined) return;
      stateRef.current = r.state;
      setState(r.state);
      setLast({ picked: option, correct: r.correct });
      const q = p.questions[qi];
      log('answer', {
        n: prev.results.length + 1,
        q: qi + 1,
        question: q.q,
        picked: q.options[option],
        right: q.options[q.answer],
        correct: r.correct,
        rtMs: Math.round(now() - qStart.current),
      });
      goTo('feedback');
    },
    [goTo, log, now],
  );

  const onNext = useCallback(() => {
    if (statusRef.current !== 'running' || phaseRef.current !== 'feedback') return;
    const s = stateRef.current;
    const p = currentPassage(s);
    setLast(null);
    if (p && s.picks.length < p.questions.length) {
      qStart.current = now();
      goTo('question');
      return;
    }
    const r = finishPassage(s, settings.adaptive);
    if (!r.result) return;
    stateRef.current = r.state;
    setState(r.state);
    if (settings.adaptive && r.state.wpm !== s.wpm && !isOver(r.state)) log('speed_change', { from: s.wpm, to: r.state.wpm, right: r.result.right, of: r.result.questions });
    if (isOver(r.state)) {
      const sum = summarize(r.state.results);
      goTo('done');
      log('game_over', { wpm: sum.wpm, right: sum.right, questions: sum.questions, topGoodWpm: sum.topGoodWpm });
      finish({
        result: 'won',
        stats: { wpm: sum.wpm, right: sum.right, questions: sum.questions, accuracy: Math.round(sum.share * 100), topGoodWpm: sum.topGoodWpm, chunk: settings.chunk },
      });
      return;
    }
    setChange({ from: s.wpm, to: r.state.wpm, right: r.result.right, of: r.result.questions });
    goTo('ready');
  }, [finish, goTo, log, now, settings.adaptive, settings.chunk]);

  // Enter / Space go on; 1–4 answer.
  useEffect(() => {
    if (status !== 'running') return;
    const onKey = (e: KeyboardEvent) => {
      if (e.repeat || e.ctrlKey || e.metaKey || e.altKey) return;
      const target = e.target instanceof Element ? e.target : null;
      if (target?.closest('input, select, textarea')) return;
      const p = phaseRef.current;
      if (/^[1-4]$/.test(e.key) && p === 'question') {
        e.preventDefault();
        onAnswer(Number(e.key) - 1);
      } else if (e.key === 'Enter' || e.key === ' ') {
        if (target?.closest('.ws-board button')) return;
        if (p === 'ready') {
          e.preventDefault();
          startStream();
        } else if (p === 'feedback') {
          e.preventDefault();
          onNext();
        }
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [status, onAnswer, startStream, onNext]);

  const won = status === 'finished';
  return (
    <Board
      state={state}
      phase={won ? 'done' : phase}
      chunks={chunks}
      index={index}
      last={last}
      change={change}
      started={status !== 'idle' && status !== 'stopped'}
      paused={status === 'paused'}
      won={won}
      onStart={startStream}
      onAnswer={onAnswer}
      onNext={onNext}
    />
  );
}
