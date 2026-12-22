import { useCallback, useEffect, useRef, useState } from 'react';
import type { GameProps } from '../../core/games/types';
import { Board, type Phase } from './Board';
import { answerRow, makePyramid, maxFitGap, rowGaps, rowPoints, summarize, type Row, type RowAnswer } from './engine';
import type { NumberPyramidSettings } from './settings';
import './numberpyramid.css';

const FIX_MS = 600;
const MASK_MS = 150;
const FEEDBACK_MS = 1000;
const MASK_CHARS = '#%&@';

const mask = (len: number) => Array.from({ length: len }, () => MASK_CHARS[Math.floor(Math.random() * MASK_CHARS.length)]).join('');

export function NumberPyramidGame({ settings, status, log, setStats, finish }: GameProps<NumberPyramidSettings>) {
  const fieldCh = useRef(60);
  const [pyramid, setPyramid] = useState<Row[]>([]);
  const [pi, setPi] = useState(0);
  const [ri, setRi] = useState(0);
  const [phase, setPhaseRaw] = useState<Phase>('idle');
  const [answers, setAnswers] = useState<RowAnswer[]>([]);
  const [masks, setMasks] = useState<[string, string]>(['', '']);
  const timer = useRef(0);
  const r = useRef({ phase: 'idle' as Phase, pyramid: [] as Row[], pi: 0, ri: 0, answers: [] as RowAnswer[], redo: false });

  const setPhase = (p: Phase) => {
    r.current.phase = p;
    setPhaseRaw(p);
  };

  useEffect(() => {
    const s = summarize(answers);
    setStats([
      { key: 'pyramid', label: 'Pyramid', value: `${Math.min(pi + 1, settings.pyramids)}/${settings.pyramids}` },
      { key: 'ends', label: 'Ends', value: `${s.ends}/${s.rows * 2}` },
      { key: 'widest', label: 'Widest both', value: s.widestBoth || '—' },
    ]);
  }, [answers, pi, settings.pyramids, setStats]);

  const showRow = useCallback((i: number) => {
    const cur = r.current;
    window.clearTimeout(timer.current);
    cur.ri = i;
    setRi(i);
    const len = cur.pyramid[i]?.left.length ?? 1;
    setMasks([mask(len), mask(cur.pyramid[i]?.right.length ?? len)]);
    setPhase('fix');
    timer.current = window.setTimeout(() => setPhase('flash'), FIX_MS);
  }, []);

  const startPyramid = useCallback(
    (p: number) => {
      const cur = r.current;
      const gaps = rowGaps(settings.rows, maxFitGap(fieldCh.current, settings.content));
      cur.pyramid = makePyramid(settings.content, gaps);
      cur.pi = p;
      setPi(p);
      setPyramid(cur.pyramid);
      log('pyramid_started', { n: p + 1, of: settings.pyramids, rows: settings.rows, widest: gaps[gaps.length - 1] });
      showRow(0);
    },
    [log, settings.content, settings.pyramids, settings.rows, showRow],
  );

  // The flash is timed by animation frames from the first frame it is on screen.
  useEffect(() => {
    if (phase !== 'flash' || status !== 'running') return;
    let start = 0;
    let frame = requestAnimationFrame(function loop(t) {
      if (!start) start = t;
      if (t - start >= settings.rowMs - 4) {
        setPhase('mask');
        timer.current = window.setTimeout(() => setPhase('answer'), MASK_MS);
        return;
      }
      frame = requestAnimationFrame(loop);
    });
    return () => cancelAnimationFrame(frame);
  }, [phase, status, settings.rowMs]);

  const afterFeedback = useCallback(() => {
    const cur = r.current;
    if (cur.ri + 1 < cur.pyramid.length) {
      showRow(cur.ri + 1);
      return;
    }
    const mine = cur.answers.filter((a) => a.pyramid === cur.pi);
    const s = summarize(mine);
    log('pyramid_done', { n: cur.pi + 1, ends: s.ends, rows: s.rows, widestBoth: s.widestBoth });
    if (cur.pi + 1 >= settings.pyramids) {
      const all = summarize(cur.answers);
      setPhase('done');
      log('game_over', { ends: all.ends, rows: all.rows, bothRows: all.bothRows, widestBoth: all.widestBoth });
      finish({
        result: 'won',
        stats: { endPoints: all.points - all.bothRows * 5, bothRows: all.bothRows, ends: all.ends, rows: all.rows, widestBoth: all.widestBoth || '—', left: all.leftRight, right: all.rightRight },
      });
      return;
    }
    setPhase('between');
  }, [finish, log, settings.pyramids, showRow]);

  const submit = useCallback(
    (left: string, right: string) => {
      const cur = r.current;
      if (status !== 'running' || cur.phase !== 'answer') return;
      const row = cur.pyramid[cur.ri];
      const a = answerRow(row, cur.pi, cur.ri, left, right);
      cur.answers = [...cur.answers, a];
      setAnswers(cur.answers);
      log('row', { pyramid: cur.pi + 1, row: cur.ri + 1, gap: a.gap, left: a.left, right: a.right, saidLeft: a.saidLeft, saidRight: a.saidRight, leftOk: a.leftOk, rightOk: a.rightOk, points: rowPoints(a) });
      setPhase('feedback');
      timer.current = window.setTimeout(afterFeedback, FEEDBACK_MS);
    },
    [afterFeedback, log, status],
  );

  const nextPyramid = useCallback(() => {
    if (status !== 'running' || r.current.phase !== 'between') return;
    startPyramid(r.current.pi + 1);
  }, [startPyramid, status]);

  // Start, and pausing: a row cut short by a pause is shown again with new items.
  useEffect(() => {
    const cur = r.current;
    if (status === 'running' && cur.phase === 'idle') startPyramid(0);
    else if (status === 'paused' && (cur.phase === 'fix' || cur.phase === 'flash' || cur.phase === 'mask' || cur.phase === 'feedback')) {
      window.clearTimeout(timer.current);
      cur.redo = true;
    } else if (status === 'running' && cur.redo) {
      cur.redo = false;
      if (cur.phase === 'feedback') afterFeedback();
      else {
        const old = cur.pyramid[cur.ri];
        const fresh = makePyramid(settings.content, [old.gap])[0];
        cur.pyramid = cur.pyramid.map((row, i) => (i === cur.ri ? fresh : row));
        setPyramid(cur.pyramid);
        showRow(cur.ri);
      }
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [status]);

  useEffect(() => () => window.clearTimeout(timer.current), []);

  useEffect(() => {
    if (status !== 'running') return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== 'Enter' || e.repeat) return;
      if (e.target instanceof Element && e.target.closest('input, select, textarea, button')) return;
      if (r.current.phase === 'between') {
        e.preventDefault();
        nextPyramid();
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [status, nextPyramid]);

  return (
    <Board
      phase={phase}
      content={settings.content}
      pyramid={pyramid}
      rows={settings.rows}
      pi={pi}
      pyramids={settings.pyramids}
      ri={ri}
      masks={masks}
      answers={answers}
      paused={status === 'paused'}
      onFieldCh={(ch) => (fieldCh.current = ch)}
      onSubmit={submit}
      onNext={nextPyramid}
    />
  );
}
