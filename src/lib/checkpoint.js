import { canonicalSkill } from '../../shared/skills.js';

const tasks = new Map(Object.entries({
  Docker: 'Containerize a small API and run it from a clean checkout using the README alone.',
  Kubernetes: 'Deploy a two-replica service locally, delete one pod, and verify the service still responds.',
  TypeScript: 'Type an API response and show that the compiler catches a deliberately invalid field.',
  React: 'Build a searchable list that handles loading, empty results, and a failed request.',
  'Node.js': 'Build a JSON endpoint and test its success and invalid-input responses.',
  PostgreSQL: 'Join two related tables and use EXPLAIN to compare a query before and after adding an index.',
  SQL: 'Write a join and an aggregate over a small dataset, then verify the totals by hand.',
  Git: 'Make a feature branch, resolve a merge conflict, and verify the final history.',
  Python: 'Write a script that validates a CSV and test it with both valid and malformed rows.',
  'CI/CD': 'Set up a pipeline that blocks a release on a failing test, then demonstrate a passing release.',
  'REST APIs': 'Implement a resource endpoint and test its success, missing-resource, and invalid-input responses.',
}).map(([label, task]) => [canonicalSkill(label).id, task]));

export function checkpoint(skill) {
  return tasks.get(canonicalSkill(skill)?.id) ??
    `Demonstrate ${skill} on one task from your target role. Record the steps, the expected result, and a check someone else can repeat.`;
}
