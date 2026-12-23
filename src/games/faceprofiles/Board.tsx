import type { CSSProperties } from 'react';
import { FaceSvg } from '../facerecall/FaceSvg';
import { answerText, FACT_KEYS, FACT_LABEL, isFaceQuestion, questionText, type Answer, type Person, type ProfilesSummary, type Question } from './engine';

export type Phase = 'idle' | 'study' | 'quiz' | 'feedback' | 'done';

interface Props {
  phase: Phase;
  people: readonly Person[];
  /** Person being studied. */
  studying: number;
  /** Share of this person's study time left, 0–1. */
  studyLeft: number;
  quiz: readonly Question[];
  qIndex: number;
  picked: number | null;
  answers: readonly Answer[];
  summary: ProfilesSummary | null;
  onNextPerson: () => void;
  onPick: (i: number) => void;
}

function Card({ p }: { p: Person }) {
  return (
    <div className="fp-card">
      <div className="fp-face">
        <FaceSvg face={p.face} view={p.view} label={p.name} />
      </div>
      <div className="fp-info">
        <strong className="fp-name">{p.name}</strong>
        <dl>
          {FACT_KEYS.filter((k) => p.facts[k]).map((k) => (
            <div key={k}>
              <dt>{FACT_LABEL[k]}</dt>
              <dd>{p.facts[k]}</dd>
            </div>
          ))}
        </dl>
      </div>
    </div>
  );
}

export function Board({ phase, people, studying, studyLeft, quiz, qIndex, picked, answers, summary, onNextPerson, onPick }: Props) {
  const won = phase === 'done';
  const q = quiz[Math.min(qIndex, quiz.length - 1)];
  const fb = phase === 'feedback';
  const last = answers[answers.length - 1];
  const showFace = q && (q.kind === 'name-from-face' || q.kind === 'fact-from-face');
  return (
    <div className={`fp-board${won ? ' is-won' : ''}`}>
      <div className="fp-top">
        {phase === 'study' ? (
          <span className="fp-chip">Meet {studying + 1} / {people.length}</span>
        ) : (
          <span className="fp-chip">Question {Math.min(qIndex + 1, quiz.length)} / {quiz.length}</span>
        )}
        <span className="fp-chip">{answers.filter((a) => a.correct).length} right</span>
      </div>
      {phase === 'idle' && (
        <div className="fp-intro">
          <p>
            You'll meet <strong>{people.length} people</strong>, one at a time: a face, a name and a few facts. Then answer questions about
            them, asked in different ways.
          </p>
        </div>
      )}
      {phase === 'study' && (
        <>
          <div className="fp-timebar" aria-hidden>
            <span style={{ '--p': studyLeft } as CSSProperties} />
          </div>
          <div key={studying} className="fp-study">
            <Card p={people[studying]} />
          </div>
          <button type="button" className="btn" onClick={onNextPerson}>
            {studying + 1 < people.length ? 'Next person' : 'Start the questions'} (Enter)
          </button>
        </>
      )}
      {(phase === 'quiz' || fb) && q && (
        <div className="fp-question" key={qIndex}>
          {showFace && (
            <div className="fp-face is-q">
              <FaceSvg face={people[q.person].face} view={people[q.person].view} />
            </div>
          )}
          <p className="fp-ask">{questionText(q, people)}</p>
          <div className={`fp-options${isFaceQuestion(q) ? ' is-faces' : ''}`} role="group" aria-label="Answers">
            {q.options.map((o, i) => {
              const cls = fb ? (i === q.answer ? ' is-right' : i === picked ? ' is-wrong' : ' is-dim') : '';
              return (
                <button key={i} type="button" className={`fp-option${cls}`} disabled={!!fb} onClick={() => onPick(i)} aria-label={isFaceQuestion(q) ? `Face ${i + 1}` : String(o)}>
                  {isFaceQuestion(q) ? (
                    <span className="fp-face is-option">
                      <FaceSvg face={people[o as number].face} view={people[o as number].view} />
                    </span>
                  ) : (
                    String(o)
                  )}
                  <span className="fp-key">{i + 1}</span>
                </button>
              );
            })}
          </div>
          <p className="fp-caption" aria-live="polite">
            {fb && last ? last.correct ? <span className="fp-ok">Right</span> : <span className="fp-bad">It was {answerText(q, people)}</span> : 'Pick an answer (keys 1–4).'}
          </p>
        </div>
      )}
      {won && summary && (
        <div className="fp-roster">
          {people.map((p, i) => (
            <div key={i} className="fp-mini" style={{ '--i': i } as CSSProperties}>
              <Card p={p} />
            </div>
          ))}
          <p className="fp-ok fp-final">
            {summary.correct} of {summary.questions} right · names {summary.names} · facts {summary.facts}
          </p>
        </div>
      )}
      <div className="fp-strip" aria-hidden>
        {answers.map((a, i) => (
          <span key={i} className={a.correct ? 'is-right' : 'is-wrong'} style={{ '--i': i } as CSSProperties} />
        ))}
      </div>
    </div>
  );
}
