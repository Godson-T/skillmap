import { canonicalSkill } from '../../shared/skills.js';

export const tracks = {
  'First year': ['Programming Fundamentals', 'Debugging and Testing', 'Data Structures & Algorithms'],
  'Internship prep': ['Data Structures & Algorithms', 'Algorithm Complexity', 'Git', 'SQL'],
  'Job prep': ['Algorithm Complexity', 'Object-Oriented Design', 'SQL', 'Operating Systems', 'Computer Networking'],
};

// Local calendar days stay consecutive even across daylight-saving changes.
export function calendarDay(date = new Date()) {
  return Date.UTC(date.getFullYear(), date.getMonth(), date.getDate()) / 86400000;
}

export function addTasks(tasks, labels) {
  const seen = new Set(tasks.map(task => task.id));
  const next = [...tasks];
  for (const label of labels) {
    const skill = canonicalSkill(label);
    if (!skill || seen.has(skill.id)) continue;
    seen.add(skill.id);
    next.push({ id: skill.id, label: skill.label, remaining: 60 });
  }
  return next;
}

export function currentWeek(plan, today) {
  const elapsed = today - plan.start;
  if (elapsed >= 0 && elapsed < 7) return plan;
  return { ...plan, start: elapsed < 0 ? today : today - elapsed % 7, spent: 0 };
}

export function allocate(plan, learned) {
  let available = Math.max(0, plan.budget - plan.spent);
  return plan.tasks.filter(task => !learned.has(task.id)).map(task => {
    const minutes = Math.min(available, task.remaining);
    available -= minutes;
    return { ...task, minutes };
  });
}

export function readWeek(raw, today) {
  const empty = { start: today, budget: 0, spent: 0, tasks: [] };
  try {
    const p = JSON.parse(raw);
    if (!p || !Number.isSafeInteger(p.start) || !Number.isInteger(p.budget) || p.budget < 0 || p.budget > 10080 ||
        !Number.isSafeInteger(p.spent) || p.spent < 0 || !Array.isArray(p.tasks)) return empty;
    const tasks = p.tasks.filter(t => t && typeof t.label === 'string' && canonicalSkill(t.label)?.id === t.id &&
      Number.isInteger(t.remaining) && t.remaining >= 0 && t.remaining <= 10080);
    return currentWeek({ ...empty, start: p.start, budget: p.budget, spent: p.spent, tasks }, today);
  } catch { return empty; }
}
