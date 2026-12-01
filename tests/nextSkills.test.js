import { describe, expect, it } from 'vitest';
import { pickNextSkills } from '../src/lib/nextSkills.js';
import fixture from './fixtures/report.json';

const market = { sampleSize: 40, skills: [{ skill: 'React', count: 18, share: 90 }, { skill: 'k8s', count: 9, share: 45 }, { skill: 'Docker', count: 8, share: 40 }] };

describe('pickNextSkills', () => {
  it('combines posting rank and selected path order after excluding held skills', () => {
    const t = pickNextSkills({ userSkills: ['React', 'JS'], report: fixture, market });
    expect(t.map(x => [x.skill, x.evidence])).toEqual([['Docker', 'measured'], ['TypeScript', 'estimate'], ['Kubernetes', 'measured']]);
    expect(t[0].score).toBeCloseTo(1 / 64 + 1 / 62, 12);
    expect(t[0]).toMatchObject({ pathRank: 4, marketRank: 2, count: 8, sample: 40, alsoOnPath: true });
  });
  it('falls back to the AI route without market data', () => {
    const t = pickNextSkills({ userSkills: 'React', report: fixture });
    expect(t.map(x => x.skill)).toEqual(['TypeScript', 'Node.js', 'PostgreSQL']);
    expect(t.every(x => x.evidence === 'estimate')).toBe(true);
  });
  it('expands compound requirements before ownership and small-sample checks', () => {
    const path = { steps: [{ role: 'Engineer', skillsNeeded: ['Docker & Kubernetes', 'CI/CD'] }] };
    const picks = pickNextSkills({ path, userSkills: ['Docker'], market: { sampleSize: 5, skills: [{ skill: 'k8s', count: 3 }] } });
    expect(picks.map(t => [t.skill, t.evidence])).toEqual([['Kubernetes', 'measured'], ['CI/CD', 'estimate']]);
  });
  it('ignores an empty market sample', () => {
    expect(pickNextSkills({ userSkills: [], report: fixture, market: { sampleSize: 0, skills: [{ skill: 'Go', count: 0 }] } })[0].skill).toBe('TypeScript');
  });
});

it('uses the selected path to corroborate a small sample', () => {
  const thin = { ...market, scope: 'global', sampleSize: 1, skills: ['Go', 'Kubernetes', 'Docker'].map(skill => ({ skill, count: 1, share: 100 })) };
  const picks = path => pickNextSkills({ userSkills: ['React'], report: fixture, path, market: thin });
  const [full, platform] = fixture.careerPaths;
  expect(picks(full).map(t => t.skill)).toEqual(['Docker', 'TypeScript', 'Node.js']);
  expect(picks(platform).map(t => t.skill)).toEqual(['Docker', 'Kubernetes', 'CI/CD']);
  expect(picks(full)[0]).toMatchObject({ count: 1, sample: 1, scope: 'global', alsoOnPath: true });
});

it('counts aliases once per source and fills remaining slots with unique micro-skills', () => {
  const path = { steps: [{ role: 'Developer', skillsNeeded: ['JS', 'JavaScript'] }] };
  const report = { topMicroSkills: ['javascript', 'Git', 'Git'].map(skill => ({ skill, impact: 'High' })) };
  const market = { sampleSize: 40, skills: ['JavaScript', 'JS'].map(skill => ({ skill, count: 10 })) };
  const tickets = pickNextSkills({ path, report, market });
  expect(tickets.map(t => t.skill)).toEqual(['JavaScript', 'Git']);
  expect(tickets[0].score).toBeCloseTo(2 / 61, 12);
  expect(tickets[1].marketRank).toBeUndefined();
});

it.each([29, 30])('applies the posting eligibility boundary at %i postings', sampleSize => {
  const path = { steps: [{ role: 'Developer', skillsNeeded: ['Git', 'Docker'] }] };
  const market = { sampleSize, skills: [{ skill: 'Go', count: 20 }, { skill: 'Docker', count: 10 }] };
  const tickets = pickNextSkills({ path, market });
  expect(tickets[0]).toMatchObject({ skill: 'Docker', pathRank: 2, marketRank: sampleSize < 30 ? 1 : 2 });
  expect(tickets.map(t => t.skill)).toEqual(sampleSize < 30 ? ['Docker', 'Git'] : ['Docker', 'Git', 'Go']);
});
