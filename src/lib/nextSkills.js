import { canonicalSkill, normalizeSkillList } from '../../shared/skills.js';

import { LOW_SAMPLE } from '../../shared/options.js';

/**
 * Pick the next skills to learn, measured evidence first.
 *  1. Skills real postings for the target role mention most that the user lacks (measured).
 *  2. Skills the selected career path needs that the user lacks (estimate).
 *  3. High-impact AI micro-skills (estimate).
 * @returns {Array<{ id: string, skill: string, evidence: 'measured'|'estimate', count?: number, sample?: number, share?: number, role?: string, alsoOnPath: boolean }>}
 */
export function pickNextSkills({ userSkills, report, market, path = report?.careerPaths?.[0], limit = 3 }) {
  const have = new Set(normalizeSkillList(userSkills).map(s => s.id));
  const requirements = (path?.steps ?? []).flatMap(step =>
    normalizeSkillList(step.skillsNeeded).map(skill => ({ ...skill, role: step.role })));
  const pathIds = new Set(requirements.map(skill => skill.id));
  const out = [];
  const seen = new Set();
  const add = (raw, extra) => {
    const c = canonicalSkill(raw);
    if (!c || have.has(c.id) || seen.has(c.id) || out.length >= limit) return;
    seen.add(c.id);
    out.push({ id: c.id, skill: c.label, alsoOnPath: pathIds.has(c.id), ...extra });
  };

  if (market?.sampleSize > 0) {
    for (const s of market.skills ?? []) {
      if (market.sampleSize < LOW_SAMPLE && !pathIds.has(canonicalSkill(s.skill)?.id)) continue;
      add(s.skill, { evidence: 'measured', count: s.count, sample: market.sampleSize, share: s.share, scope: market.scope, employerCount: s.employerCount, example: s.example });
    }
  }
  for (const { label, role } of requirements) add(label, { evidence: 'estimate', role });
  for (const m of (report?.topMicroSkills ?? []).filter(x => x.impact === 'High')) add(m.skill, { evidence: 'estimate', role: null });
  return out;
}
