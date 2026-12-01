import { LOW_SAMPLE } from '../../shared/options.js';
import { canonicalSkill, normalizeSkillList } from '../../shared/skills.js';
const rankContribution = rank => rank ? 1 / (60 + rank) : 0;

const programming = 'Programming Fundamentals';
const structures = 'Data Structures & Algorithms';
const complexity = 'Algorithm Complexity';

export const prerequisites = new Map(Object.entries({
  'Debugging and Testing': [programming],
  [structures]: [programming],
  [complexity]: [structures],
  'Object-Oriented Design': [programming],
  'Operating Systems': [programming],
  'Computer Networking': ['Operating Systems'],
  'REST APIs': ['Computer Networking'],
  'Data Quality': ['SQL'],
  'AI Fundamentals': [programming],
  'Machine Learning': ['AI Fundamentals', 'Statistics', 'Python'],
  'Model Evaluation': ['Machine Learning'],
  'Deep Learning': ['Machine Learning'],
  JavaScript: [programming],
  TypeScript: ['JavaScript'],
  React: ['JavaScript'],
  'Node.js': ['JavaScript'],
  PostgreSQL: ['SQL'],
  Python: [programming],
  Git: [programming],
  SQL: [programming],
  Docker: ['Operating Systems'],
  Kubernetes: ['Docker'],
}));

// Select a foundation profile for the requested role. Its generated path supplies
// the specific tools and requirements, including for custom career titles.
export const profiles = [
  [/machine learning|\bai\b|data scien|computer vision|\bnlp\b/i, ['Statistics', 'Machine Learning', 'Model Evaluation', 'Stakeholder Communication']],
  [/data engineer|analytics|database/i, ['SQL', 'Data Quality', 'Statistics', 'AI Fundamentals', 'Stakeholder Communication']],
  [/platform|cloud|devops|reliability|network|security/i, ['Operating Systems', 'Computer Networking', 'Debugging and Testing', 'Written Communication']],
  [/manager|tech lead|architect/i, ['System Design', 'AI Fundamentals', 'Stakeholder Communication', 'Written Communication']],
  [/frontend|front.end|mobile|ios|android/i, [structures, 'Debugging and Testing', 'Written Communication']],
  [/backend|full.stack|software|developer|engineer/i, [structures, 'SQL', 'Debugging and Testing', 'Written Communication']],
];

export function planCareer(path, goal, completed, market) {
  const role = goal?.trim() || path.steps.at(-1)?.role || path.pathName;
  const specific = profiles.find(([pattern]) => pattern.test(role))?.[1] ?? [structures, 'Written Communication'];
  const pathLabels = normalizeSkillList(path.steps.flatMap(step => step.skillsNeeded)).map(s => s.label);
  const labels = curriculumSkills([...pathLabels, ...specific, programming, 'Problem Solving', 'Teamwork', 'AI Fundamentals']);
  const core = new Set(labels.map(label => canonicalSkill(label).id));
  if (market?.sampleSize >= LOW_SAMPLE) {
    for (const item of market.skills ?? []) {
      if (item.count > 0) labels.push(item.skill);
    }
  }
  const tasks = curriculumSkills(labels).map(canonicalSkill);
  const result = recommend(tasks, completed, market, core);
  return { ...result, tasks, role };
}

export function curriculumSkills(labels) {
  const skills = new Map();
  function visit(label) {
    const skill = canonicalSkill(label);
    if (!skill || skills.has(skill.id)) return;
    skills.set(skill.id, skill.label);
    for (const parent of prerequisites.get(skill.label) ?? []) visit(parent);
  }
  labels.forEach(visit);
  return [...skills.values()];
}

// Max heap over the ready frontier. Each skill enters and leaves once.
function frontier(before) {
  const heap = [];
  function swap(a, b) { [heap[a], heap[b]] = [heap[b], heap[a]]; }
  return {
    get length() { return heap.length; },
    push(task) {
      let i = heap.push(task) - 1;
      while (i > 0) {
        const parent = Math.floor((i - 1) / 2);
        if (!before(heap[i], heap[parent])) break;
        swap(i, parent);
        i = parent;
      }
    },
    pop() {
      const first = heap[0];
      const last = heap.pop();
      if (!heap.length) return first;
      heap[0] = last;
      let i = 0;
      while (2 * i + 1 < heap.length) {
        let child = 2 * i + 1;
        if (child + 1 < heap.length && before(heap[child + 1], heap[child])) child++;
        if (!before(heap[child], heap[i])) break;
        swap(i, child);
        i = child;
      }
      return first;
    },
  };
}

export function recommend(tasks, completed, market, core = null) {
  const byId = new Map(tasks.map(t => [t.id, t]));
  const children = new Map(tasks.map(t => [t.id, []]));
  const pending = new Map();
  const rank = new Map();
  const postings = new Map();
  if (market?.sampleSize > 0) {
    for (const item of market.skills ?? []) {
      const id = canonicalSkill(item.skill)?.id;
      if (byId.has(id) && !completed.has(id) && item.count > 0 && !rank.has(id)) {
        rank.set(id, rank.size + 1);
        postings.set(id, item);
      }
    }
  }
  const edges = [];
  const scores = new Map();
  const availableNow = new Set();
  const ready = frontier((a, b) => {
    if (availableNow.has(a.id) !== availableNow.has(b.id)) return availableNow.has(a.id);
    return scores.get(a.id) > scores.get(b.id) || (scores.get(a.id) === scores.get(b.id) && a.id < b.id);
  });
  const gapRanks = new Map();
  for (const task of tasks) {
    let count = 0;
    for (const label of prerequisites.get(task.label) ?? []) {
      const parent = canonicalSkill(label).id;
      if (!byId.has(parent)) continue;
      edges.push({ from: parent, to: task.id, label: 'prerequisite' });
      children.get(parent).push(task.id);
      if (!completed.has(parent)) count++;
    }
    pending.set(task.id, count);
    if (completed.has(task.id)) continue;
    if (!core || core.has(task.id)) gapRanks.set(task.id, gapRanks.size + 1);
    scores.set(task.id, rankContribution(gapRanks.get(task.id)) + rankContribution(rank.get(task.id)));
    if (!count) { availableNow.add(task.id); ready.push(task); }
  }
  const ordered = [];
  while (ready.length) {
    const task = ready.pop();
    ordered.push(task);
    for (const id of children.get(task.id)) {
      const n = pending.get(id) - 1;
      pending.set(id, n);
      if (n === 0 && !completed.has(id)) ready.push(byId.get(id));
    }
  }
  const nodes = tasks.map(t => ({ id: t.id, label: t.label, type: completed.has(t.id) ? 'current' : 'bridge' }));
  const tickets = ordered.filter(t => availableNow.has(t.id)).slice(0, 3).map(task => {
    const posting = postings.get(task.id);
    return { ...posting, id: task.id, skill: task.label, evidence: posting ? 'measured' : 'study',
      study: true, pathRank: gapRanks.get(task.id), marketRank: rank.get(task.id), sample: market?.sampleSize,
      scope: market?.scope };
  });
  return { ordered, availableNow, tickets, graph: { nodes, edges } };
}

// Generated associations add context. Only curriculum prerequisites constrain the queue.
export function careerGraph(graph, goal, source) {
  const nodes = [...graph.nodes, { id: '@goal', label: goal, type: 'target' }];
  const edges = [...graph.edges];
  const keys = new Set(edges.map(e => JSON.stringify([e.from, e.to])));
  const ids = new Set(graph.nodes.map(n => n.id));
  const outgoing = new Set(edges.map(e => e.from));
  for (const node of graph.nodes) {
    if (!outgoing.has(node.id)) edges.push({ from: node.id, to: '@goal', label: 'prepares for' });
  }
  const lookup = new Map(source?.nodes.map(n => [n.id, canonicalSkill(n.label)?.id]));
  for (const edge of source?.edges ?? []) {
    const from = lookup.get(edge.from), to = lookup.get(edge.to);
    const key = JSON.stringify([from, to]);
    if (from !== to && ids.has(from) && ids.has(to) && !keys.has(key)) {
      keys.add(key);
      edges.push({ from, to, label: 'AI-suggested connection' });
    }
  }
  return { nodes, edges };
}

export function mergeCareerGraph(report, study) {
  if (!study) return report;
  const nodes = [...report.nodes];
  const bySkill = new Map(nodes.map(n => [(n.type === 'target' ? 'goal:' : '') + canonicalSkill(n.label).id, n.id]));
  const ids = new Set(nodes.map(n => n.id));
  const mapping = new Map();
  for (const node of study.nodes) {
    const key = (node.type === 'target' ? 'goal:' : '') + canonicalSkill(node.label).id;
    let id = bySkill.get(key);
    if (id === undefined) {
      id = 'study:' + node.id;
      while (ids.has(id)) id += ':';
      ids.add(id);
      bySkill.set(key, id);
      nodes.push({ ...node, id });
    }
    mapping.set(node.id, id);
  }
  const edges = new Map(report.edges.map(e => [JSON.stringify([e.from, e.to]), e]));
  for (const e of study.edges) {
    const from = mapping.get(e.from), to = mapping.get(e.to);
    const key = JSON.stringify([from, to]);
    if (from !== to && (e.label === 'prerequisite' || !edges.has(key))) edges.set(key, { ...e, from, to });
  }
  return { nodes, edges: [...edges.values()] };
}
