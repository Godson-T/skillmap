import { describe, expect, it } from 'vitest';
import { careerGraph, curricula, curriculumSkills, mergeStudyGraph, recommend } from '../src/lib/studyGraph.js';
import { addTasks } from '../src/lib/studyWeek.js';
import { canonicalSkill } from '../shared/skills.js';

const id = label => canonicalSkill(label).id;
const queue = labels => addTasks([], curriculumSkills(labels));
describe('personalized study ranking', () => {
  it.each(Object.keys(curricula))('orders every prerequisite before its dependent on %s', track => {
    const tasks = queue(curricula[track].skills);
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
  it('unlocks evaluation after mastery and merges aliases without duplicate edges', () => {
    const tasks = queue(['Model Evaluation']);
    const done = new Set(tasks.filter(t => t.label !== 'Model Evaluation').map(t => t.id));
    const result = recommend(tasks, done, null);
    expect([...result.availableNow]).toEqual([id('Model Evaluation')]);
    const graph = careerGraph(result.graph, 'ML Engineer');
    const merged = mergeStudyGraph({ nodes: [{ id: 'saved', label: 'ML', type: 'bridge' }], edges: [] }, graph);
    expect(merged.edges.some(e => e.from === 'saved' && e.to === 'study:' + id('Model Evaluation'))).toBe(true);
    expect(new Set(merged.nodes.map(n => n.id)).size).toBe(merged.nodes.length);
  });
});
