import { useCallback, useEffect, useRef, useState } from 'react';
import type { GameProps } from '../../core/games/types';
import { usePausableClock } from '../../core/session/usePausableClock';
import { Board, type Phase } from './Board';
import { answer, createGame, currentPerson, isDone, roundIndex, summarize, testIndex, type Answer, type NameTagsState } from './engine';
import { studyMs, type NameTagsSettings } from './settings';
import './nametags.css';

const INTRO_MS = 1500;
const GAP_MS = 350;
const QUIZ_INTRO_MS = 1300;
const FEEDBACK_MS = 1000;
const FEEDBACK_MISS_MS = 1700;

export function NameTagsGame({ settings, status, log, setStats, finish }: GameProps<NameTagsSettings>) {
  const [state, setState] = useState(() => createGame(settings));
  const [phase, setPhase] = useState<Phase>('idle');
  const [studyIdx, setStudyIdx] = useState(0);
  const [progress, setProgress] = useState(0);
  const [pickedName, setPickedName] = useState<string | null>(null);
  const [pickedJob, setPickedJob] = useState<string | null>(null);
  const [last, setLast] = useState<Answer | null>(null);
  const stateRef = useRef<NameTagsState>(state);
  const phaseRef = useRef<Phase>('idle');
  const studyRef = useRef(0);
  const lastRef = useRef<Answer | null>(null);
  const now = usePausableClock(status);
  const phaseAt = useRef(0);
  const perPerson = studyMs(settings.study);
  const jobs = settings.details === 'job';

  const goTo = useCallback((p: Phase, at?: number) => {
    phaseRef.current = p;
    phaseAt.current = at ?? phaseAt.current;
    setPhase(p);
  }, []);

  useEffect(() => {
    if (status === 'running' && phaseRef.current === 'idle') {
      log('round_started', { people: settings.people, study: settings.study, details: settings.details });
      goTo('intro', now());
    }
  }, [status, now, log, goTo, settings.people, settings.study, settings.details]);

  useEffect(() => {
    if (status !== 'running') return;
    const tick = () => {
      const t = now();
      const elapsed = t - phaseAt.current;
      const p = phaseRef.current;
      const n = stateRef.current.settings.people;
      if (p === 'intro' && elapsed >= INTRO_MS) {
        studyRef.current = 0;
        setStudyIdx(0);
        goTo('study', t);
      } else if (p === 'study') {
        // Each person is shown for the study time, then a short blank before the next.
        setProgress(Math.min(1, elapsed / perPerson));
        if (elapsed >= perPerson + GAP_MS) {
          if (studyRef.current + 1 >= n) goTo('quiz-intro', t);
          else {
            studyRef.current += 1;
            setStudyIdx(studyRef.current);
            phaseAt.current = t;
          }
        }
      } else if (p === 'quiz-intro' && elapsed >= QUIZ_INTRO_MS) {
        goTo('test', t);
      } else if (p === 'feedback' && elapsed >= (lastRef.current?.nameRight && lastRef.current.jobRight !== false ? FEEDBACK_MS : FEEDBACK_MISS_MS)) {
        const s = stateRef.current;
        setLast(null);
        setPickedName(null);
        setPickedJob(null);
        if (isDone(s)) {
          goTo('done', t);
          const sum = summarize(s);
          log('finished', { names: sum.names, jobs: jobs ? sum.jobs : null, wrong: sum.wrong, tests: sum.tests });
          finish({
            result: 'won',
            stats: { names: sum.names, ...(jobs ? { jobs: sum.jobs } : {}), wrong: sum.wrong, nameAccuracy: sum.nameAccuracy, perfect: `${sum.perfect}/${sum.tests}`, medianRtMs: sum.medianRtMs },
          });
        } else if (testIndex(s) === 0) goTo('intro', t);
        else goTo('test', t);
      }
    };
    tick();
    const id = window.setInterval(tick, 50);
    return () => window.clearInterval(id);
  }, [status, now, goTo, log, finish, perPerson, jobs]);

  const submit = useCallback(
    (name: string | null, job: string | null) => {
      if (phaseRef.current !== 'test' || !name || (jobs && !job)) return;
      const r = answer(stateRef.current, name, jobs ? job : null, now() - phaseAt.current);
      if (!r) return;
      stateRef.current = r.state;
      setState(r.state);
      setLast(r.record);
      lastRef.current = r.record;
      const a = r.record;
      log('match', { round: a.round + 1, name: r.person.name, job: r.person.job, givenName: a.givenName, givenJob: a.givenJob, nameRight: a.nameRight, jobRight: a.jobRight, points: a.points, rtMs: a.rtMs });
      goTo('feedback', now());
    },
    [goTo, jobs, log, now],
  );

  const onName = useCallback(
    (v: string) => {
      if (status !== 'running' || phaseRef.current !== 'test') return;
      setPickedName(v);
      submit(v, pickedJob);
    },
    [status, submit, pickedJob],
  );
  const onJob = useCallback(
    (v: string) => {
      if (status !== 'running' || phaseRef.current !== 'test') return;
      setPickedJob(v);
      submit(pickedName, v);
    },
    [status, submit, pickedName],
  );

  useEffect(() => {
    const sum = summarize(state);
    setStats([
      { key: 'round', label: 'Round', value: `${roundIndex(state) + 1}/${state.rounds.length}` },
      { key: 'names', label: 'Names', value: `${sum.names}/${sum.tests}` },
      ...(jobs ? [{ key: 'jobs', label: 'Jobs', value: `${sum.jobs}/${sum.tests}` }] : []),
    ]);
  }, [state, setStats, jobs]);

  // During feedback the card shows the person just answered; the state has already moved on.
  const round = phase === 'feedback' && last ? last.round : phase === 'done' ? state.rounds.length - 1 : roundIndex(state);
  const cur = currentPerson(state);
  const person =
    phase === 'study'
      ? state.rounds[round].people[studyIdx]
      : phase === 'feedback' && last
        ? state.rounds[last.round].people[last.person]
        : phase === 'test' && cur
          ? cur.person
          : null;
  const step = phase === 'study' ? studyIdx + 1 : phase === 'feedback' && last ? (state.answers.length - 1) % settings.people + 1 : testIndex(state) + 1;
  return (
    <Board
      state={state}
      phase={phase}
      round={round}
      person={person}
      step={step}
      progress={progress}
      pickedName={pickedName}
      pickedJob={pickedJob}
      last={last}
      paused={status === 'paused'}
      onName={onName}
      onJob={onJob}
    />
  );
}
