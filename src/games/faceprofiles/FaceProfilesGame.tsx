import { useCallback, useEffect, useRef, useState } from 'react';
import type { GameProps } from '../../core/games/types';
import { usePausableClock } from '../../core/session/usePausableClock';
import { Board, type Phase } from './Board';
import { answerText, makePeople, makeQuiz, summarize, type Answer } from './engine';
import type { FaceProfilesSettings } from './settings';
import './faceprofiles.css';

const FEEDBACK_MS = 1100;
const FEEDBACK_WRONG_MS = 2000;

export function FaceProfilesGame({ settings, status, log, setStats, finish }: GameProps<FaceProfilesSettings>) {
  const [people] = useState(() => makePeople(settings));
  const [quiz] = useState(() => makeQuiz(people, settings.facts));
  const [phase, setPhaseRaw] = useState<Phase>('idle');
  const [studying, setStudying] = useState(0);
  const [studyLeft, setStudyLeft] = useState(1);
  const [qIndex, setQIndex] = useState(0);
  const [picked, setPicked] = useState<number | null>(null);
  const [answers, setAnswers] = useState<Answer[]>([]);
  const now = usePausableClock(status);
  const studyMs = settings.studyS * 1000;
  const r = useRef({ phase: 'idle' as Phase, since: 0, studying: 0, q: 0, answers: [] as Answer[], wait: 0 });

  const setPhase = useCallback(
    (p: Phase) => {
      r.current.phase = p;
      r.current.since = now();
      setPhaseRaw(p);
    },
    [now],
  );

  const meet = useCallback(
    (i: number) => {
      r.current.studying = i;
      setStudying(i);
      setStudyLeft(1);
      setPhase('study');
      const p = people[i];
      log('person_met', { n: i + 1, name: p.name, ...p.facts });
    },
    [people, setPhase, log],
  );

  const nextPerson = useCallback(() => {
    const cur = r.current;
    if (status !== 'running' || cur.phase !== 'study') return;
    if (cur.studying + 1 < people.length) meet(cur.studying + 1);
    else {
      log('quiz_started', { questions: quiz.length });
      setPhase('quiz');
    }
  }, [status, people.length, meet, quiz.length, log, setPhase]);

  useEffect(() => {
    if (status === 'running' && r.current.phase === 'idle') meet(0);
  }, [status, meet]);

  const onPick = useCallback(
    (i: number) => {
      const cur = r.current;
      if (status !== 'running' || cur.phase !== 'quiz') return;
      const q = quiz[cur.q];
      if (i < 0 || i >= q.options.length) return;
      const correct = i === q.answer;
      cur.answers = [...cur.answers, { n: cur.q + 1, kind: q.kind, correct }];
      setAnswers(cur.answers);
      setPicked(i);
      log('answer', { n: cur.q + 1, kind: q.kind, person: people[q.person].name, right: answerText(q, people), correct });
      cur.wait = correct ? FEEDBACK_MS : FEEDBACK_WRONG_MS;
      setPhase('feedback');
    },
    [status, quiz, people, log, setPhase],
  );

  // Study timer and feedback pauses, on the pausable clock.
  useEffect(() => {
    if (status !== 'running') return;
    const id = window.setInterval(() => {
      const cur = r.current;
      const t = now() - cur.since;
      if (cur.phase === 'study') {
        setStudyLeft(Math.max(0, 1 - t / studyMs));
        if (t >= studyMs) nextPerson();
      } else if (cur.phase === 'feedback' && t >= cur.wait) {
        if (cur.q + 1 >= quiz.length) {
          const s = summarize(quiz, cur.answers);
          setPhase('done');
          log('game_over', { correct: s.correct, questions: s.questions, names: s.names, facts: s.facts });
          finish({ result: 'won', stats: { correct: s.correct, questions: s.questions, accuracy: `${s.accuracy}%`, names: s.names, facts: s.facts } });
        } else {
          cur.q += 1;
          setQIndex(cur.q);
          setPicked(null);
          setPhase('quiz');
        }
      }
    }, 50);
    return () => window.clearInterval(id);
  }, [status, now, studyMs, nextPerson, quiz, setPhase, log, finish]);

  useEffect(() => {
    if (status !== 'running') return;
    const onKey = (e: KeyboardEvent) => {
      if (e.repeat || e.ctrlKey || e.metaKey || e.altKey) return;
      if (e.target instanceof Element && e.target.closest('input, select, textarea')) return;
      if (e.key === 'Enter' && r.current.phase === 'study') {
        if (e.target instanceof Element && e.target.closest('button')) return;
        e.preventDefault();
        nextPerson();
        return;
      }
      const k = Number(e.key);
      if (!Number.isInteger(k) || k < 1 || k > 4 || r.current.phase !== 'quiz') return;
      e.preventDefault();
      onPick(k - 1);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [status, nextPerson, onPick]);

  useEffect(() => {
    setStats([
      { key: 'question', label: 'Question', value: `${Math.min(qIndex + 1, quiz.length)} / ${quiz.length}` },
      { key: 'correct', label: 'Right', value: answers.filter((a) => a.correct).length },
    ]);
  }, [qIndex, quiz.length, answers, setStats]);

  return (
    <Board
      phase={status === 'idle' ? 'idle' : phase}
      people={people}
      studying={studying}
      studyLeft={studyLeft}
      quiz={quiz}
      qIndex={qIndex}
      picked={picked}
      answers={answers}
      summary={phase === 'done' ? summarize(quiz, answers) : null}
      onNextPerson={nextPerson}
      onPick={onPick}
    />
  );
}
