import { learningResource } from '../lib/learningResources.js';

export default function LearningLink({ skill }) {
  const resource = learningResource(skill);
  if (!resource) return <span>No verified free resource yet.</span>;
  return <a href={resource.url} target="_blank" rel="noopener noreferrer">{resource.title}</a>;
}
