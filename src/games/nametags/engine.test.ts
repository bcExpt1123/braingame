import { describe, expect, it } from 'vitest';
import { seededRng } from '../../core/utils/random';
import { answer, createGame, currentPerson, faceDiff, isDone, JOB_POINTS, MIN_FACE_DIFF, NAME_POINTS, options, ROUNDS, roundIndex, summarize, testIndex, WRONG_PENALTY, type NameTagsState } from './engine';
import { JOBS, NAMES } from './people';
import { describeSettings, normalizeSettings } from './settings';

describe('settings and data', () => {
  it('normalizes bad input to defaults', () => {
    expect(normalizeSettings({ people: 5, study: 'x', details: 'both' })).toEqual({ people: 4, study: 'normal', details: 'name' });
    expect(normalizeSettings({ people: 10, study: 'short', details: 'job' })).toEqual({ people: 10, study: 'short', details: 'job' });
    expect(describeSettings(normalizeSettings({ details: 'job' }))).toBe('4 people · normal study · name + job');
  });
  it('has enough distinct names and jobs', () => {
    expect(new Set(NAMES).size).toBe(NAMES.length);
    expect(NAMES.length).toBeGreaterThanOrEqual(10 * ROUNDS);
    expect(new Set(JOBS).size).toBe(JOBS.length);
    expect(JOBS.length).toBeGreaterThanOrEqual(10);
  });
});

describe('createGame', () => {
  it('uses unique names across the game and distinct faces in each round', () => {
    for (const people of [3, 6, 10]) {
      for (let seed = 0; seed < 10; seed++) {
        const g = createGame(normalizeSettings({ people, details: 'job' }), seededRng(seed));
        expect(g.rounds).toHaveLength(ROUNDS);
        const names = g.rounds.flatMap((r) => r.people.map((p) => p.name));
        expect(new Set(names).size).toBe(people * ROUNDS);
        for (const r of g.rounds) {
          expect(new Set(r.people.map((p) => p.job)).size).toBe(people);
          for (let i = 0; i < people; i++) for (let j = i + 1; j < people; j++) expect(faceDiff(r.people[i].face, r.people[j].face)).toBeGreaterThanOrEqual(MIN_FACE_DIFF);
          expect([...r.order].sort((a, b) => a - b)).toEqual(r.people.map((_, i) => i));
          expect(r.order[0]).not.toBe(0);
        }
      }
    }
  });
  it('leaves jobs out in names mode and sorts the options', () => {
    const g = createGame(normalizeSettings({ people: 6 }), seededRng(1));
    expect(g.rounds[0].people.every((p) => p.job == null)).toBe(true);
    const o = options(g.rounds[0]);
    expect(o.jobs).toEqual([]);
    expect(o.names).toEqual([...o.names].sort((a, b) => a.localeCompare(b)));
    expect(o.names).toHaveLength(6);
  });
});

describe('answer', () => {
  const play = (s: NameTagsState, rightName: boolean, rightJob: boolean) => {
    const cur = currentPerson(s)!;
    const others = s.rounds[cur.round].people.filter((p) => p !== cur.person);
    return answer(s, rightName ? cur.person.name : others[0].name, cur.person.job == null ? null : rightJob ? cur.person.job : others[0].job, 1500)!;
  };

  it('scores names, walks through the rounds in test order and ends', () => {
    let s = createGame(normalizeSettings({ people: 3 }), seededRng(2));
    expect(currentPerson(s)!.index).toBe(s.rounds[0].order[0]);
    const r1 = play(s, true, true);
    expect(r1.record).toMatchObject({ nameRight: true, jobRight: null, points: NAME_POINTS });
    const r2 = play(r1.state, false, false);
    expect(r2.record.points).toBe(-WRONG_PENALTY);
    s = play(r2.state, true, true).state;
    expect(roundIndex(s)).toBe(1);
    expect(testIndex(s)).toBe(0);
    while (!isDone(s)) s = play(s, true, true).state;
    expect(currentPerson(s)).toBeNull();
    expect(answer(s, 'Ada', null, 1)).toBeNull();
    expect(summarize(s)).toMatchObject({ names: 8, jobs: 0, wrong: 1, tests: 9, nameAccuracy: 89, perfect: 8, medianRtMs: 1500 });
  });
  it('scores names and jobs separately', () => {
    const s = createGame(normalizeSettings({ people: 4, details: 'job' }), seededRng(3));
    expect(play(s, true, true).record.points).toBe(NAME_POINTS + JOB_POINTS);
    expect(play(s, true, false).record).toMatchObject({ nameRight: true, jobRight: false, points: NAME_POINTS - WRONG_PENALTY });
    expect(play(s, false, true).record.points).toBe(JOB_POINTS - WRONG_PENALTY);
    const after = play(play(s, false, false).state, true, false).state;
    expect(summarize(after)).toMatchObject({ names: 1, jobs: 0, wrong: 3, perfect: 0 });
  });
});
