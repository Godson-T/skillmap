import { describe, expect, it } from 'vitest';
import { pickNextSkills } from '../src/lib/nextSkills.js';
import fixture from './fixtures/report.json';

const market = { sampleSize: 40, skills: [{ skill: 'React', count: 18, share: 90 }, { skill: 'k8s', count: 9, share: 45 }, { skill: 'Docker', count: 8, share: 40 }] };

describe('pickNextSkills', () => {
  it('puts measured, missing skills first, then the AI route', () => {
    const t = pickNextSkills({ userSkills: ['React', 'JS'], report: fixture, market });
    expect(t.map(x => [x.skill, x.evidence])).toEqual([['Kubernetes', 'measured'], ['Docker', 'measured'], ['TypeScript', 'estimate']]);
    expect(t[1]).toMatchObject({ count: 8, sample: 40, alsoOnPath: true });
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
  expect(picks(platform).map(t => t.skill)).toEqual(['Kubernetes', 'Docker', 'CI/CD']);
  expect(picks(full)[0]).toMatchObject({ count: 1, sample: 1, scope: 'global', alsoOnPath: true });
});
