import { canonicalSkill, normalizeSkillList } from '../../shared/skills.js';

import { LOW_SAMPLE } from '../../shared/options.js';

// Reciprocal rank fusion (Cormack et al., SIGIR 2009); see the README.
export const rankContribution = rank => rank ? 1 / (60 + rank) : 0;

export function pickNextSkills({ userSkills, report, market, path = report?.careerPaths?.[0], limit = 3 }) {
  const have = new Set(normalizeSkillList(userSkills).map(s => s.id));
  const requirements = (path?.steps ?? []).flatMap(step =>
    normalizeSkillList(step.skillsNeeded).map(skill => ({ ...skill, role: step.role })));
  const candidates = new Map();
  for (const { id, label, role } of requirements) {
    if (have.has(id) || candidates.has(id)) continue;
    candidates.set(id, { id, skill: label, role, evidence: 'estimate', alsoOnPath: true, pathRank: candidates.size + 1 });
  }

  let marketRank = 0;
  if (market?.sampleSize > 0) {
    for (const item of market.skills ?? []) {
      const skill = canonicalSkill(item.skill);
      if (!skill || have.has(skill.id) || !(item.count > 0)) continue;
      const existing = candidates.get(skill.id);
      if (existing?.marketRank || (market.sampleSize < LOW_SAMPLE && !existing)) continue;
      candidates.set(skill.id, {
        ...existing, id: skill.id, skill: skill.label, evidence: 'measured',
        alsoOnPath: Boolean(existing), marketRank: ++marketRank,
        count: item.count, sample: market.sampleSize, share: item.share,
        scope: market.scope, employerCount: item.employerCount, example: item.example,
      });
    }
  }
  const ranked = [...candidates.values()].map(ticket => ({
    ...ticket, score: rankContribution(ticket.pathRank) + rankContribution(ticket.marketRank),
  })).sort((a, b) => b.score - a.score || (a.pathRank ?? Infinity) - (b.pathRank ?? Infinity));

  for (const item of report?.topMicroSkills ?? []) {
    if (ranked.length >= limit) break;
    const skill = canonicalSkill(item.skill);
    if (item.impact !== 'High' || !skill || have.has(skill.id) || candidates.has(skill.id)) continue;
    const ticket = { id: skill.id, skill: skill.label, evidence: 'estimate', alsoOnPath: false };
    candidates.set(skill.id, ticket);
    ranked.push(ticket);
  }
  return ranked.slice(0, Math.max(0, limit));
}
