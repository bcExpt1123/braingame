import type { CSSProperties, ReactNode } from 'react';
import { FaceSvg } from '../facerecall/FaceSvg';
import { options, ROUNDS, type Answer, type NameTagsState, type Person } from './engine';

export type Phase = 'idle' | 'intro' | 'study' | 'quiz-intro' | 'test' | 'feedback' | 'done';

interface Props {
  state: NameTagsState;
  phase: Phase;
  round: number;
  /** Person on the card: the one being met, or the one being asked about. */
  person: Person | null;
  /** 1-based position in the study or test sequence. */
  step: number;
  progress: number;
  pickedName: string | null;
  pickedJob: string | null;
  last: Answer | null;
  paused: boolean;
  onName: (n: string) => void;
  onJob: (j: string) => void;
}

const view = (p: Person) => ({ turn: 0 as const, glasses: p.glasses, smile: false });

function Card({ person, tag, className, style }: { person: Person; tag: ReactNode; className?: string; style?: CSSProperties }) {
  return (
    <div className={`nt-card${className ? ` ${className}` : ''}`} style={style}>
      <div className="nt-face">
        <FaceSvg face={person.face} view={view(person)} />
      </div>
      <div className="nt-tag">{tag}</div>
    </div>
  );
}

export function Board({ state, phase, round, person, step, progress, pickedName, pickedJob, last, paused, onName, onJob }: Props) {
  const n = state.settings.people;
  const jobs = state.settings.details === 'job';
  const r = state.rounds[round];
  const opts = options(r);
  const won = phase === 'done';
  const testing = phase === 'test' || phase === 'feedback';
  const fb = phase === 'feedback' ? last : null;
  const chip = (label: string, value: string, picked: string | null, right: string | null | undefined, onPick: (v: string) => void) => {
    let cls = '';
    if (fb) cls = value === right ? ' is-right' : value === picked ? ' is-wrong' : ' is-dim';
    else if (value === picked) cls = ' is-picked';
    return (
      <button key={value} type="button" className={`nt-chip${cls}`} disabled={phase !== 'test'} aria-label={`${label} ${value}`} onClick={() => onPick(value)}>
        {value}
      </button>
    );
  };
  return (
    <div className={`nt-board${won ? ' is-won' : ''}`}>
      <div className="qm-top">
        <span className="qm-chip">Round {round + 1}/{ROUNDS}</span>
        {phase === 'study' && <span className="qm-chip">Meet {step}/{n}</span>}
        {testing && <span className="qm-chip">Who's this? {step}/{n}</span>}
      </div>
      <div className="qm-timebar" aria-hidden>
        <span style={{ '--p': phase === 'study' ? progress : 0 } as CSSProperties} />
      </div>
      {paused ? (
        <div className="nt-stage" />
      ) : phase === 'idle' ? (
        <div className="nt-stage nt-note muted">Meet {n} people, one at a time. Then they come back in a different order: pick {jobs ? 'the name and job' : 'the name'} of each.</div>
      ) : phase === 'intro' ? (
        <div className="nt-stage nt-note">
          <strong>Round {round + 1}</strong>
          <span className="muted">Meet {n} people</span>
        </div>
      ) : phase === 'quiz-intro' ? (
        <div className="nt-stage nt-note">
          <strong>Who's who?</strong>
          <span className="muted">They're back in a different order</span>
        </div>
      ) : phase === 'study' && person ? (
        <div className="nt-stage">
          <Card
            key={`s${round}-${step}`}
            className="is-meet"
            person={person}
            tag={
              <>
                <span className="nt-hello">Hello, my name is</span>
                <strong className="nt-name">{person.name}</strong>
                {person.job && <span className="nt-job">{person.job}</span>}
              </>
            }
          />
        </div>
      ) : testing && person ? (
        <div className="nt-stage nt-test">
          <Card
            key={`t${round}-${step}`}
            className={fb ? (fb.nameRight && fb.jobRight !== false ? 'is-right' : 'is-wrong') : 'is-ask'}
            person={person}
            tag={
              fb ? (
                <>
                  <strong className="nt-name">{person.name}</strong>
                  {person.job && <span className="nt-job">{person.job}</span>}
                </>
              ) : (
                <>
                  <strong className="nt-name">{pickedName ?? '?'}</strong>
                  {jobs && <span className="nt-job">{pickedJob ?? '?'}</span>}
                </>
              )
            }
          />
          <div className="nt-options">
            <div className="nt-chips" role="group" aria-label="Names">
              {opts.names.map((v) => chip('Name', v, fb ? fb.givenName : pickedName, fb ? person.name : null, onName))}
            </div>
            {jobs && (
              <div className="nt-chips is-jobs" role="group" aria-label="Jobs">
                {opts.jobs.map((v) => chip('Job', v, fb ? fb.givenJob : pickedJob, fb ? person.job : null, onJob))}
              </div>
            )}
          </div>
        </div>
      ) : won ? (
        <div className="nt-stage nt-gallery">
          {r.people.map((p, i) => (
            <Card
              key={i}
              person={p}
              style={{ '--i': i } as CSSProperties}
              tag={
                <>
                  <strong className="nt-name">{p.name}</strong>
                  {p.job && <span className="nt-job">{p.job}</span>}
                </>
              }
            />
          ))}
        </div>
      ) : (
        <div className="nt-stage" />
      )}
      <p className={`nt-status${fb ? (fb.nameRight && fb.jobRight !== false ? ' is-right' : ' is-wrong') : ''}`} aria-live="polite">
        {fb
          ? fb.nameRight && fb.jobRight !== false
            ? `✓ Right · +${fb.points}`
            : `✗ ${[!fb.nameRight && `not ${fb.givenName}`, fb.jobRight === false && `not a ${fb.givenJob}`].filter(Boolean).join(', ')} · ${fb.points >= 0 ? '+' : ''}${fb.points}`
          : won
            ? `Done! ${state.answers.filter((a) => a.nameRight).length} of ${state.answers.length} names right`
            : phase === 'test'
              ? jobs
                ? 'Pick a name and a job.'
                : 'Pick the name.'
              : ''}
      </p>
      <div className="nt-strip" aria-hidden>
        {Array.from({ length: ROUNDS * n }, (_, i) => {
          const a = state.answers[i];
          return <span key={i} className={a ? (a.nameRight && a.jobRight !== false ? 'is-right' : 'is-wrong') : undefined} style={{ '--i': i } as CSSProperties} />;
        })}
      </div>
    </div>
  );
}
