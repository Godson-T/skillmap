import { canonicalSkill } from '../../shared/skills.js';

// Public learning material reviewed on 2026-12-02. Match whole canonical skills only.
const resources = [
  [["Programming Fundamentals","CS Fundamentals"], 'Harvard CS50x', 'https://cs50.harvard.edu/x/'],
  [["Data Structures & Algorithms","Algorithm Complexity"], 'MIT Introduction to Algorithms', 'https://ocw.mit.edu/courses/6-006-introduction-to-algorithms-fall-2011/'],
  [["Operating Systems"], 'Operating Systems: Three Easy Pieces', 'https://pages.cs.wisc.edu/~remzi/OSTEP/'],
  [["Python"], 'The Python Tutorial', 'https://docs.python.org/3/tutorial/'],
  [["Git"], 'Pro Git', 'https://git-scm.com/book/en/v2'],
  [["SQL","PostgreSQL"], 'PostgreSQL SQL tutorial', 'https://www.postgresql.org/docs/current/tutorial.html'],
  [["AI Fundamentals"], 'Harvard CS50 Introduction to Artificial Intelligence', 'https://cs50.harvard.edu/ai/'],
  [["Machine Learning"], 'Google Machine Learning Crash Course', 'https://developers.google.com/machine-learning/crash-course'],
  [["TypeScript"], 'TypeScript Handbook', 'https://www.typescriptlang.org/docs/handbook/intro.html'],
  [["React"], 'React Quick Start', 'https://react.dev/learn'],
  [["JavaScript"], 'MDN JavaScript Guide', 'https://developer.mozilla.org/en-US/docs/Web/JavaScript/Guide'],
  [["Docker"], 'Docker: What is a container?', 'https://docs.docker.com/get-started/docker-concepts/the-basics/what-is-a-container/'],
  [["Kubernetes"], 'Kubernetes concepts overview', 'https://kubernetes.io/docs/concepts/overview/'],
  [["AWS"], 'AWS services overview', 'https://docs.aws.amazon.com/whitepapers/latest/aws-overview/introduction.html'],
  [["Teamwork"], 'GitHub guide to collaborative code reviews', 'https://docs.github.com/en/pull-requests/reference/pull-request-reviews'],
  [["Databricks"], 'Databricks platform introduction', 'https://docs.databricks.com/aws/en/introduction/'],
  [["Written Communication"], 'Google Technical Writing One', 'https://developers.google.com/tech-writing/one'],
  [["Node.js"], 'Introduction to Node.js', 'https://nodejs.org/en/learn/getting-started/introduction-to-nodejs'],
];
const bySkill = new Map();
for (const [skills, title, url] of resources) {
  for (const skill of skills) bySkill.set(canonicalSkill(skill).id, { title, url });
}

export function learningResource(skill) {
  return bySkill.get(canonicalSkill(skill)?.id);
}
