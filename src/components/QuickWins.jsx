import LearningLink from './LearningLink.jsx';
import { learningResource } from '../lib/learningResources.js';

export default function QuickWins({ micro, routeSkills }) {
  const covered = routeSkills.filter(skill => learningResource(skill));
  return (
    <div className="sheet">
      <div className="table-wrap">
        <table className="tt qw stack">
          <thead>
            <tr>
              <th scope="col">Skill</th>
              <th scope="col">Learn time<span className="dagger">†</span></th>
              <th scope="col">Impact<span className="dagger">†</span></th>
              <th scope="col">Free resource</th>
            </tr>
          </thead>
          <tbody>
            {micro.map(m => (
              <tr key={m.skill}>
                <td className="station">{m.skill}</td>
                <td className="num est">{m.learnTime}</td>
                <td><span className={`impact impact-${m.impact}`}>{m.impact}</span></td>
                <td className="wide">
                  <span className="links">
                    <LearningLink skill={m.skill} />
                  </span>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      {covered.length > 0 && (
        <div className="yt">
          <span className="yt-label">Free reading for your route</span>
          {covered.map(s => (
            <a key={s} href={learningResource(s).url} target="_blank" rel="noopener noreferrer">
              {s} · {learningResource(s).title}
            </a>
          ))}
        </div>
      )}
    </div>
  );
}
