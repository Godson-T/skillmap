import { useEffect, useState } from 'react';
import { addTasks, allocate, calendarDay, currentWeek, readWeek, tracks } from '../lib/studyWeek.js';
import { checkpoint } from '../lib/checkpoint.js';
import TicketEvidence from './TicketEvidence.jsx';

const key = 'skillmap.study-week.v1';
function load() {
  try { return readWeek(localStorage.getItem(key), calendarDay()); }
  catch { return readWeek(null, calendarDay()); }
}

export default function StudyWeek({ tickets, learned, held, onToggle }) {
  const [plan, setPlan] = useState(load);
  const [source, setSource] = useState('First year');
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
  const completed = new Set([...learned.keys(), ...held]);
  const schedule = allocate(plan, completed);
  const next = schedule.find(t => t.minutes > 0);
  let heading = 'All planned checkpoints complete';
  if (next) heading = 'Start today · ' + next.label;
  else if (schedule.length) heading = plan.spent >= plan.budget ? 'Weekly budget used' : 'Review your checkpoint estimates';
  const end = new Date((plan.start + 6) * 86400000).toLocaleDateString(undefined, { timeZone: 'UTC', month: 'short', day: 'numeric' });
  const routeSource = 'Selected route tickets';
  const selected = source === routeSource && !tickets.length ? 'First year' : source;
  function build(e) {
    e.preventDefault();
    const hours = Number(new FormData(e.currentTarget).get('hours'));
    const labels = tracks[selected] ?? tickets.map(t => t.skill);
    setPlan(previous => {
      const p = previous.budget ? currentWeek(previous, calendarDay()) : { ...previous, start: calendarDay() };
      return { ...p, budget: Math.round(hours * 60), tasks: addTasks(p.tasks, labels) };
    });
  }
  function record(task, minutes) {
    setPlan(previous => {
      const p = currentWeek(previous, calendarDay());
      const allowed = allocate(p, completed).find(t => t.id === task.id)?.minutes ?? 0;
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
        {Object.keys(tracks).map(t => <option key={t}>{t}</option>)}
        {tickets.length > 0 && <option>{routeSource}</option>}
      </select></label>
      <label>Available hours per week<input type="number" name="hours" min="0.25" max="168" step="0.25" required
        defaultValue={plan.budget ? plan.budget / 60 : ''} placeholder="e.g. 4" /></label>
      <button className="btn btn-quiet">Plan checkpoints</button>
    </form>
    {plan.budget > 0 && <>
      <h3>{heading}</h3>
      <p>{next && next.minutes + ' min available for this checkpoint. '}{plan.spent} of {plan.budget} min logged this week, ending {end}.</p>
      <ol className="study-queue">{schedule.map(task =>
        <li key={task.id}>
          <strong>{task.label}</strong><p>{checkpoint(task.label)}</p>
          <form onSubmit={e => {
            e.preventDefault();
            const remaining = Number(new FormData(e.currentTarget).get('remaining'));
            setPlan(p => ({ ...p, tasks: p.tasks.map(t => t.id === task.id ? { ...t, remaining } : t) }));
          }} className="study-controls">
            <label>Minutes remaining<input key={task.remaining} type="number" name="remaining" min="1" max="10080" required defaultValue={task.remaining} /></label>
            <button className="btn btn-quiet">Update estimate</button>
          </form>
          <p>{task.minutes} min this week{task.remaining > task.minutes && ' · ' + (task.remaining - task.minutes) + ' min carried forward'}</p>
          {task.minutes > 0 && <form className="study-controls" onSubmit={e => {
            e.preventDefault();
            record(task, Number(new FormData(e.currentTarget).get('minutes')));
          }}>
            <label>Minutes practiced<input key={task.minutes} type="number" name="minutes" min="1" max={task.minutes} defaultValue={task.minutes} required /></label>
            <button className="btn btn-quiet">Log practice</button>
          </form>}
          <button type="button" className="btn btn-quiet" onClick={() => onToggle(task.id)}>Mark checkpoint learned</button>
          <button type="button" className="btn btn-quiet" onClick={() => setPlan(p => ({
            ...p, tasks: p.tasks.filter(t => t.id !== task.id),
          }))}>Remove from week</button>
          <TicketEvidence id={task.id} skill={task.label} />
        </li>
      )}</ol>
      {plan.tasks.filter(t => learned.has(t.id)).map(t => <details className="study-evidence" key={t.id}>
        <summary>{t.label} · learned</summary>
        <TicketEvidence id={t.id} skill={t.label} />
        <button type="button" className="btn btn-quiet" onClick={() => onToggle(t.id)}>Reopen checkpoint</button>
      </details>)}
    </>}
    {error && <p role="alert">{error}</p>}
  </section>;
}
