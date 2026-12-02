import { describe, expect, it } from 'vitest';
import { routeFocus, planCareer, profiles, curriculumSkills, recommend } from '../src/lib/careerRecommendations.js';
import { extractSkills } from '../server/market/extract.js';
import { canonicalSkill } from '../shared/skills.js';

const id = label => canonicalSkill(label).id;
const queue = labels => curriculumSkills(labels).map(canonicalSkill);
describe('personalized study ranking', () => {
  it.each(profiles)('orders every prerequisite before its dependent on %s', (_, skills) => {
    const tasks = queue(skills);
    const { ordered, graph } = recommend(tasks, new Set(), null);
    const positions = new Map(ordered.map((t, i) => [t.id, i]));
    expect(positions.size).toBe(tasks.length);
    for (const e of graph.edges) expect(positions.get(e.from)).toBeLessThan(positions.get(e.to));
  });
  it('uses demand among available skill gaps and preserves foundational gates', () => {
    const tasks = queue(['Python', 'SQL', 'Machine Learning']);
    const held = new Set([id('Programming Fundamentals')]);
    const market = { sampleSize: 18, skills: ['Machine Learning', 'Docker', 'SQL'].map(skill => ({ skill, count: 4 })) };
    const result = recommend(tasks, held, market);
    expect(result.ordered[0].label).toBe('SQL');
    expect(result.availableNow.has(id('Machine Learning'))).toBe(false);
    expect(result.ordered.some(t => t.id === id('Docker') || held.has(t.id))).toBe(false);
    expect(recommend(tasks, held, null).ordered[0].label).toBe('Python');
  });
  it('unlocks evaluation after mastery and focuses its map on the unlocked skill', () => {
    const tasks = queue(['Model Evaluation']);
    const done = new Set(tasks.filter(t => t.label !== 'Model Evaluation').map(t => t.id));
    const result = recommend(tasks, done, null);
    expect([...result.availableNow]).toEqual([id('Model Evaluation')]);
    const focus = routeFocus({ ...result, role: 'ML Engineer' });
    expect(focus.graph.nodes.map(n => n.label)).toContain('Model Evaluation');
  });
});

it('matches the chosen career and counts explicit professional skills in a posting', () => {
  const path = { steps: [{ role: 'Intern', skillsNeeded: ['Git'] }] };
  const sample = { sampleSize: 8, skills: [{ skill: 'Teamwork', count: 6 }] };
  const ml = planCareer(path, 'Machine Learning Engineer', new Set(), sample);
  const cloud = planCareer(path, 'Cloud Architect', new Set(), sample);
  expect(ml.tickets[0]).toMatchObject({ skill: 'Teamwork', evidence: 'measured', count: 6 });
  expect(ml.tasks.map(t => t.label)).toContain('Model Evaluation');
  expect(cloud.tasks.map(t => t.label)).toContain('Computer Networking');
  expect(cloud.tasks.map(t => t.label)).not.toContain('Model Evaluation');
  const found = extractSkills('Strong written communication skills, AI literacy and cross-functional collaboration.');
  expect([...found]).toEqual(expect.arrayContaining(['Written Communication', 'AI Fundamentals', 'Teamwork']));
  expect(extractSkills('We build communication networks.').has('Written Communication')).toBe(false);
});

it.each([0, 29, 30])('uses market-only skills at the sample boundary (%i)', sampleSize => {
  const result = planCareer({ steps: [{ role: 'Analyst', skillsNeeded: ['SQL'] }] }, 'Analyst', new Set(),
    { sampleSize, skills: [{ skill: 'Pandas', count: 1 }] });
  expect(result.tasks.some(t => t.label === 'Pandas')).toBe(sampleSize >= 30);
});
it('deduplicates aliases across the career path and posting evidence', () => {
  const path = { steps: [{ role: 'Developer', skillsNeeded: ['JS', 'JavaScript'] }] };
  const result = planCareer(path, 'Developer', new Set([id('Programming Fundamentals')]),
    { sampleSize: 30, skills: ['JS', 'JavaScript'].map(skill => ({ skill, count: 5 })) });
  expect(result.tickets[0]).toMatchObject({ skill: 'JavaScript', pathRank: 1, marketRank: 1 });
  expect(result.tasks.filter(t => t.id === id('JS'))).toHaveLength(1);
});

it('keeps the three highest ready technical skills and separates soft skills even when demand ranks them first', () => {
  const skills = ['Teamwork', 'Git', 'SQL', 'Docker', 'Model Evaluation', 'Statistics', 'Linux', 'Leadership'];
  const career = planCareer({ steps: [{ skillsNeeded: skills }] }, 'Data Engineer',
    new Set([id('Programming Fundamentals')]), { sampleSize: 8, skills: [{ skill: 'Teamwork', count: 7 }] });
  const focus = routeFocus(career, { nodes: [{ id: 'soft', label: 'Teamwork' }], edges: [] });
  expect(focus.graph.nodes.map(n => n.label)).toEqual(expect.arrayContaining(['Git', 'SQL', 'CS Fundamentals', 'Operating Systems', 'Data Structures & Algorithms', 'Data Engineer']));
  expect(focus.graph.nodes.map(n => n.label)).not.toContain('Teamwork');
  expect(focus.graph.edges).toContainEqual({ from: id('CS Fundamentals'), to: id('Operating Systems'), label: 'foundation area' });
  expect(focus.softSkills.map(s => s.label)).toEqual(expect.arrayContaining(['Teamwork', 'Leadership']));
});

it('keeps posting-only vendors behind foundations in a 42-posting full-stack sample', () => {
  const path = { steps: [{ skillsNeeded: ['JavaScript', 'React'] }] };
  const market = { sampleSize: 42, skills: [
    { skill: 'Databricks', count: 15, employerCount: 1 }, { skill: 'AWS', count: 12, employerCount: 2 },
  ] };
  const done = new Set();
  for (const skill of ['Programming Fundamentals', 'CS Fundamentals', 'Data Structures & Algorithms', 'Operating Systems']) {
    const career = planCareer(path, 'Full Stack Developer', done, market);
    expect(routeFocus(career).next.label).toBe(skill);
    expect(career.tickets.map(t => t.skill)).toContain(skill);
    expect(career.tickets.map(t => t.skill)).not.toContain('Databricks');
    done.add(id(skill));
  }
});

it('reserves a foundation ticket when three eligible role skills have posting evidence', () => {
  const skills = ['SQL', 'Git', 'Python'];
  const result = planCareer({ steps: [{ skillsNeeded: skills }] }, 'Backend Engineer', new Set([id('Programming Fundamentals')]),
    { sampleSize: 42, skills: skills.map(skill => ({ skill, count: 8 })) });
  expect(result.tickets.map(t => t.skill)).toEqual(['SQL', 'Git', 'CS Fundamentals']);
});
