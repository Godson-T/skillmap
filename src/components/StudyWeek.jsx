import { useEffect, useMemo, useState } from 'react';
import { addTasks, allocate, calendarDay, currentWeek, readWeek } from '../lib/studyWeek.js';
import { checkpoint } from '../lib/checkpoint.js';
import RouteMap from './RouteMap.jsx';
import { careerGraph, curricula, curriculumSkills, recommend } from '../lib/studyGraph.js';
import { postJSON } from '../lib/api.js';
import { normalizeSkillList } from '../../shared/skills.js';

const key = 'skillmap.study-week.v1';
function load() {
  try { return readWeek(localStorage.getItem(key), calendarDay()); }
  catch { return readWeek(null, calendarDay()); }
}

export default function StudyWeek({ path, reportGraph, goal, location, marketState, learned, held, onToggle, onGraph }) {
  const [plan, setPlan] = useState(load);
  const [source, setSource] = useState(plan.track ?? 'First year');
  const [error, setError] = useState('');
  useEffect(() => {
    try { localStorage.setItem(key, JSON.stringify(plan)); setError(''); }
    catch { setError('Your browser could not save this week. Keep this page open to retain your changes.'); }
  }, [plan]);
  useEffect(() => {
    const refresh = () => setPlan(p => currentWeek(p, calendarDay()));
    const timer = setInterval(refresh, 60000);
    window.addEventListener('focus', refresh);
    return () => { clearInterval(timer); window.removeEventListener('focus', refresh); };
  }, []);
  const routeSource = 'Selected career path';
  const activeRole = plan.goal || curricula[plan.track]?.role;
  const matchingReport = Boolean(activeRole && activeRole === goal);
  const reportSample = matchingReport ? marketState.market : null;
  const age = Date.now() - Date.parse(reportSample?.fetchedAt);
  const freshReport = age >= 0 && age < 3600000;
  const waitingForReport = matchingReport && marketState.status === 'loading';
  const [sample, setSample] = useState(null);
  useEffect(() => {
    if (!activeRole || freshReport || waitingForReport) return;
    const controller = new AbortController();
    postJSON('/api/market', { goal: activeRole, location }, { signal: controller.signal })
      .then(({ market }) => { if (!controller.signal.aborted) setSample({ activeRole, location, market }); })
      .catch(() => { if (!controller.signal.aborted) setSample({ activeRole, location, market: null }); });
    return () => controller.abort();
  }, [activeRole, location, freshReport, waitingForReport]);
  const ownSample = sample?.activeRole === activeRole && sample?.location === location ? sample : null;
  const market = freshReport ? reportSample : ownSample?.market;
  const completed = useMemo(() => new Set([...learned.keys(), ...held]), [learned, held]);
  const { ordered, graph, availableNow, tickets } = useMemo(() => recommend(plan.tasks, completed, market), [plan.tasks, completed, market]);
  const rankedPlan = { ...plan, tasks: ordered };
  const schedule = allocate(rankedPlan, completed);
  const title = plan.goal || plan.track || 'Saved study plan';
  const mapped = useMemo(() => careerGraph(graph, title, matchingReport ? reportGraph : null), [graph, title, matchingReport, reportGraph]);
  useEffect(() => {
    const samePath = Boolean(path) && plan.track === routeSource && path?.pathName === plan.pathName && (goal || '') === (plan.goal || '');
    const aligned = plan.track === routeSource ? samePath : matchingReport;
    onGraph(plan.budget && (aligned || plan.track === 'First year') ? { graph: mapped, tickets: aligned ? tickets : null } : null);
    return () => onGraph(null);
  }, [plan.budget, plan.track, plan.pathName, plan.goal, path, goal, routeSource, matchingReport, mapped, tickets, onGraph]);
  const studyPath = useMemo(() => ({ pathName: title, steps: [{ role: 'Study checkpoints',
    skillsNeeded: plan.tasks.map(t => t.label) }] }), [title, plan.tasks]);
  const next = schedule.find(t => t.minutes > 0 && availableNow.has(t.id));
  let heading = 'All planned checkpoints complete';
  if (next) heading = 'Start today · ' + next.label;
  else if (schedule.length) heading = plan.spent >= plan.budget ? 'Weekly budget used' : 'Review your checkpoint estimates';
  const end = new Date((plan.start + 6) * 86400000).toLocaleDateString(undefined, { timeZone: 'UTC', month: 'short', day: 'numeric' });
  const selected = Object.hasOwn(curricula, source) || (source === routeSource && path) ? source : 'First year';
  function build(e) {
    e.preventDefault();
    const hours = Number(new FormData(e.currentTarget).get('hours'));
    const usingRoute = selected === routeSource;
    const labels = usingRoute ? ['Programming Fundamentals', ...normalizeSkillList(path.steps.flatMap(s => s.skillsNeeded)).map(s => s.label)] : curricula[selected].skills;
    const newGoal = usingRoute ? goal : curricula[selected].role;
    const skills = curriculumSkills(labels);
    setPlan(previous => {
      const p = previous.budget ? currentWeek(previous, calendarDay()) : { ...previous, start: calendarDay() };
      const existing = new Map(p.tasks.map(t => [t.id, t]));
      const tasks = addTasks([], skills).map(t => existing.get(t.id) ?? t);
      return { ...p, track: selected, goal: newGoal, pathName: usingRoute ? path.pathName : undefined, budget: Math.round(hours * 60), tasks };
    });
  }
  function record(task, minutes) {
    setPlan(previous => {
      const p = currentWeek(previous, calendarDay());
      const allowed = allocate({ ...p, tasks: recommend(p.tasks, completed, market).ordered }, completed).find(t => t.id === task.id)?.minutes ?? 0;
      if (!Number.isInteger(minutes) || minutes < 1 || minutes > allowed) return p;
      return { ...p, spent: p.spent + minutes, tasks: p.tasks.map(t =>
        t.id === task.id ? { ...t, remaining: t.remaining - minutes } : t) };
    });

  }
  return <section id="study-week" className="section sheet sheet-pad study-week" aria-labelledby="study-title">
    <h2 id="study-title">Plan your study week</h2>
    <p>Choose checkpoints for the next seven days. Unfinished work stays in your queue.</p>
    <form className="study-controls" onSubmit={build}>
      <label>Preparation track<select value={selected} onChange={e => setSource(e.target.value)}>
        {Object.keys(curricula).map(t => <option key={t}>{t}</option>)}
        {path && <option>{routeSource}</option>}
      </select></label>
      <label>Available hours per week<input type="number" name="hours" min="0.25" max="168" step="0.25" required
        defaultValue={plan.budget ? plan.budget / 60 : ''} placeholder="e.g. 4" /></label>
      <button className="btn btn-quiet">Plan checkpoints</button>
    </form>
    {plan.budget > 0 && <>
      <h3>{heading}</h3>
      <p>{next && next.minutes + ' min available for this checkpoint. '}{plan.spent} of {plan.budget} min logged this week, ending {end}.</p>
      <p>{market?.sampleSize > 0 ? `Demand signal: ${market.sampleSize} postings for ${activeRole} (${market.scope === 'global' ? 'worldwide' : location}).`
        : activeRole ? (ownSample ? 'No usable posting sample. Using track order and prerequisites.' : 'Checking postings for this career track…') : 'Foundation track · curriculum order.'}</p>
      <details className="weekly-map"><summary>Explore the study knowledge graph</summary>
        <RouteMap graph={mapped} path={studyPath} market={market} locationLabel={location}
          learned={learned} onToggle={onToggle} userSkills={plan.tasks.filter(t => held.has(t.id)).map(t => t.label)}
          connectionLabel="Curriculum prerequisites and career connections" />
      </details>
      <ol className="study-queue">{schedule.map(task =>
        <li key={task.id}>
          <strong>{task.label}</strong><p>{checkpoint(task.label)}</p>
          <p>{task.minutes} min this week{task.remaining > task.minutes && ' · ' + (task.remaining - task.minutes) + ' min carried forward'}{!availableNow.has(task.id) && ' · after prerequisites'}</p>
          <details><summary>Practice and estimate</summary>
          <form onSubmit={e => {
            e.preventDefault();
            const remaining = Number(new FormData(e.currentTarget).get('remaining'));
            setPlan(p => ({ ...p, tasks: p.tasks.map(t => t.id === task.id ? { ...t, remaining } : t) }));
          }} className="study-controls">
            <label>Minutes remaining<input key={task.remaining} type="number" name="remaining" min="1" max="10080" required defaultValue={task.remaining} /></label>
            <button className="btn btn-quiet">Update estimate</button>
          </form>
          {task.minutes > 0 && availableNow.has(task.id) && <form className="study-controls" onSubmit={e => {
            e.preventDefault();
            record(task, Number(new FormData(e.currentTarget).get('minutes')));
          }}>
            <label>Minutes practiced<input key={task.minutes} type="number" name="minutes" min="1" max={task.minutes} defaultValue={task.minutes} required /></label>
            <button className="btn btn-quiet">Log practice</button>
          </form>}
          </details>
          <button type="button" className="btn btn-quiet" onClick={() => onToggle(task.id)}>Mark checkpoint learned</button>
        </li>
      )}</ol>
      {plan.tasks.filter(t => learned.has(t.id)).map(t => <details className="study-evidence" key={t.id}>
        <summary>{t.label} · learned</summary>
        <button type="button" className="btn btn-quiet" onClick={() => onToggle(t.id)}>Reopen checkpoint</button>
      </details>)}
    </>}
    {error && <p role="alert">{error}</p>}
  </section>;
}
