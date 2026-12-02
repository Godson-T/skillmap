import LearningLink from './LearningLink.jsx';
import { useId, useMemo, useRef, useState, useSyncExternalStore } from 'react';
import { ArrowLeft, ArrowRight, RotateCcw } from 'lucide-react';
import { routeStations, trackPath } from '../lib/routeStations.js';

import { canonicalSkill, normalizeSkillList } from '../../shared/skills.js';
import { postingScope } from '../lib/marketCopy.js';
import { checkpoint } from '../lib/checkpoint.js';

const phone = () => window.matchMedia?.('(max-width: 720px)');
function subscribe(resize) {
  const query = phone();
  query?.addEventListener('change', resize);
  return () => query?.removeEventListener('change', resize);
}
const isVertical = () => phone()?.matches ?? false;
const types = { current: 'Held skill', bridge: 'Bridge skill', target: 'Target role' };

export default function RouteMap({ next, graph, path, market, locationLabel, learned, onToggle, userSkills, careerSkills, careerRole, connectionLabel = 'AI-estimated connections †' }) {
  const vertical = useSyncExternalStore(subscribe, isVertical, () => false);
  const { stations, edges, width, height } = useMemo(() => routeStations(graph, vertical), [graph, vertical]);
  const [selected, setSelected] = useState(null);
  const buttons = useRef(new Map());
  const marker = useId().replaceAll(':', '');
  const active = stations.find(n => n.id === selected);
  const steps = path.steps;
  const pathIds = useMemo(() => new Set(normalizeSkillList(steps.flatMap(s => s.skillsNeeded)).map(s => s.id)), [steps]);
  const heldIds = useMemo(() => new Set(normalizeSkillList(userSkills).map(s => s.id)), [userSkills]);
  const skill = active && active.type !== 'target' ? canonicalSkill(active.label) : null;
  const stops = skill ? steps.filter(s => normalizeSkillList(s.skillsNeeded).some(item => item.id === skill.id)) : [];
  const careerFoundation = skill && careerSkills?.some(item => item.id === skill.id);
  const evidence = skill && market?.skills.find(s => canonicalSkill(s.skill)?.id === skill.id);
  const links = active ? edges.filter(e => e.from === selected || e.to === selected) : [];
  const neighbors = new Set(links.flatMap(e => [e.from, e.to]));

  function follow(id) {
    setSelected(id);
    const button = buttons.current.get(id);
    button?.focus({ preventScroll: true });
    button?.scrollIntoView({
      block: 'nearest', inline: 'nearest',
      behavior: window.matchMedia?.('(prefers-reduced-motion: reduce)').matches ? 'instant' : 'smooth',
    });
  }

  if (!stations.length) return <p className="sheet sheet-pad">No technical skills are ready to recommend on this path.</p>;
  return (
    <div className="sheet skill-map" onKeyDown={e => {
      if (e.key === 'Escape' && active) { buttons.current.get(selected)?.focus(); setSelected(null); }
    }}>
      {next && <div className="map-focus"><button type="button" className="btn btn-quiet" onClick={() => follow(next.id)}>
        Focus first · {next.label}
      </button></div>}
      <div className="map-legend">
        <span><i className="lg" />Held skill</span>
        <span><i className="lg ring" />Skill to learn</span>
        <span><i className="lg term" />Target role</span>
        <span><i className="path-key" />On selected path</span>
        <span className="est">{connectionLabel}</span>
      </div>
      <div className="graph-window">
        <svg className="graph-canvas" viewBox={`0 0 ${width} ${height}`}
          style={{ minWidth: width, height }} role="group" aria-label="Skill connections">
          <defs>
            <marker id={marker} viewBox="0 0 8 8" refX="7" refY="4" markerWidth="4" markerHeight="4" orient="auto-start-reverse">
              <path d="M0 0 L8 4 L0 8 Z" fill="context-stroke" />
            </marker>
          </defs>
          <g aria-hidden="true">
            {edges.map(e => <path key={JSON.stringify([e.from, e.to])}
              className={'graph-track' + (active ? (e.from === selected || e.to === selected ? ' traced' : ' muted') : '')}
              d={trackPath(e, vertical, width, height)} markerEnd={`url(#${marker})`} />)}
            {links.map(e => <path key={JSON.stringify([selected, e.from, e.to])}
              className="graph-trace" pathLength="1" d={trackPath(e, vertical, width, height)} />)}
          </g>
          {stations.map(n => <foreignObject key={n.id} x={n.x - 71} y={n.y - 28} width="142" height="56">
            <button type="button" className={'graph-node ' + n.type
                + (n.type !== 'target' && pathIds.has(canonicalSkill(n.label)?.id) ? ' on-path' : '')
                + (active && n.id !== selected && !neighbors.has(n.id) ? ' distant' : '')}
              ref={el => { if (el) buttons.current.set(n.id, el); else buttons.current.delete(n.id); }}
              aria-label={n.label + ', ' + types[n.type]} aria-pressed={selected === n.id}
              title={n.label} onClick={() => setSelected(selected === n.id ? null : n.id)}>
              <i aria-hidden="true" className={'lg ' + (n.type === 'bridge' ? 'ring' : n.type === 'target' ? 'term' : '')} />
              <span>{n.label}{n.type !== 'target' && learned.has(canonicalSkill(n.label)?.id) && ' ✓'}</span>
            </button>
          </foreignObject>)}
        </svg>
      </div>
      <div className="graph-detail">
        {active ? <>
          <div className="graph-selection">
            <h3>{active.label}</h3>
            <button className="btn btn-quiet" type="button" onClick={() => { buttons.current.get(selected)?.focus(); setSelected(null); }}>
              <RotateCcw size={14} />Show all
            </button>
          </div>
          {skill && <div className="station-actions">
            <p>{stops.length ? path.pathName + ' · ' + stops.map(s => s.role).join(' → ') : careerFoundation ? 'Career preparation · ' + careerRole : 'Outside the selected timetable'}</p>
            {evidence && <p>{evidence.count} of {market.sampleSize} postings{postingScope(market.scope, locationLabel)} mention this skill.
              {evidence.employerCount > 0 && <> Across {evidence.employerCount} {evidence.employerCount === 1 ? 'employer' : 'employers'}.</>}
              {evidence.example && <> <a href={evidence.example.url} target="_blank" rel="noopener noreferrer">See {evidence.example.company} posting</a>.</>}</p>}
            <p><strong>Checkpoint</strong> {checkpoint(skill.label)}</p>
            <p><strong>Free resource</strong> <LearningLink skill={skill.label} /></p>
            {heldIds.has(skill.id) ? <p>In your starting skills</p> :
              <button type="button" className="btn btn-quiet" aria-pressed={learned.has(skill.id)}
                onClick={() => onToggle(skill.id)}>{learned.has(skill.id) ? 'Undo learned' : 'Mark as learned'}</button>}
          </div>}
          <p className="sr-only" role="status">{active.label}, {links.length} direct connections</p>
          {links.length ? <ul aria-label={'Connections for ' + active.label} className="graph-links">
            {links.map(e => {
              const outgoing = e.from === selected;
              const other = outgoing ? e.end : e.start;
              const Arrow = outgoing ? ArrowRight : ArrowLeft;
              return <li key={JSON.stringify([e.from, e.to])}><button type="button" onClick={() => follow(other.id)}>
                <Arrow size={15} aria-hidden="true" /><span className="sr-only">{outgoing ? 'To ' : 'From '}</span>
                {other.label}{e.label && <small>{e.label}</small>}
              </button></li>;
            })}
          </ul> : <p>This skill has no direct connections in this plan.</p>}
        </> : <p>Select a skill to trace its connections.</p>}
      </div>
    </div>
  );
}
