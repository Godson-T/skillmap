import TicketEvidence from './TicketEvidence.jsx';
import { checkpoint } from '../lib/checkpoint.js';
import { Check, Ticket } from 'lucide-react';
import { postingScope } from '../lib/marketCopy.js';

const search = {
  YouTube: (s) => `https://www.youtube.com/results?search_query=${encodeURIComponent(`${s} tutorial`)}`,
  Coursera: (s) => `https://www.coursera.org/search?query=${encodeURIComponent(s)}`,
};

const fmtDay = (iso) => {
  try { return new Date(iso).toLocaleDateString(undefined, { day: 'numeric', month: 'short' }); } catch { return ''; }
};

function Why({ t, location, sample }) {
  if (sample) return <>Named in <strong className="num">{t.count} of {t.sample}</strong> postings in this example.</>;
  if (t.evidence === 'study') return <>This checkpoint develops a skill for your selected career.</>;
  if (t.evidence === 'measured') {
    return (
      <>Named in <strong className="num">{t.count} of {t.sample}</strong> real postings for your role{postingScope(t.scope, location)}.
        {t.employerCount > 0 && <> Across {t.employerCount} {t.employerCount === 1 ? 'employer' : 'employers'}.</>}
        {t.alsoOnPath ? ' Also on your timetable.' : ''}
        {t.example && <> <a href={t.example.url} target="_blank" rel="noopener noreferrer">See {t.example.company} posting</a>.</>}</>
    );
  }
  return (
    <span className="est">
      {t.role ? `Your route needs it on the way to ${t.role}.` : 'A quick, high-impact win.'}<span className="dagger" aria-label="AI estimate">†</span>
    </span>
  );
}

/** One card ticket. `learnedOn` is an ISO date when punched. */
export function Stub({ t, serial, destination, learnedOn, onToggle, location, sample = false }) {
  const punched = Boolean(learnedOn);
  return (
    <li className={`stub${punched ? ' is-punched' : ''}`}>
      {!sample && <div className="ticket-position"><span>{punched ? 'Career ticket' : 'Priority ' + serial}</span><span>{punched ? 'Completed' : 'To learn'}</span></div>}
      <div className="stub-head">
        <h3 className="stub-skill">{t.skill}</h3>
        {t.evidence === 'measured'
          ? <span className="mark mark-measured">Measured</span>
          : <span className="mark mark-estimate">{t.study ? 'Career foundation' : 'AI estimate'}</span>}
      </div>
      <p className="stub-why"><Why t={t} location={location} sample={sample} /></p>
      {!sample && <p className="ticket-checkpoint"><strong>Practice checkpoint</strong> {checkpoint(t.skill)}</p>}
      {!sample && <TicketEvidence id={t.id} skill={t.skill} />}
      <div className="stub-foot">
        {!sample && (
          <>
            <span className="stub-links">
              <a href={search.YouTube(t.skill)} target="_blank" rel="noopener noreferrer">YouTube</a>
              <a href={search.Coursera(t.skill)} target="_blank" rel="noopener noreferrer">Coursera</a>
            </span>
            <button type="button" className="punch" aria-pressed={punched} onClick={() => onToggle(t.id)}>
              {punched ? <Check size={14} aria-hidden="true" /> : <Ticket size={14} aria-hidden="true" />}
              {punched ? 'Learned' : 'Punch when learned'}
            </button>
          </>
        )}
        <span className="stub-print num">
          <span>No. {String(serial).padStart(4, '0')}{destination ? ` · to ${destination}` : ''}</span>
          {punched && <span className="punched-on">Punched {fmtDay(learnedOn)}</span>}
        </span>
      </div>
    </li>
  );
}

/** The next skills to learn, as punchable card-ticket stubs. */
export function NextTickets({ tickets, learned, onToggle, locationLabel, destination, waitingForPostings }) {
  if (!tickets.length) {
    return (
      <div className="sheet sheet-pad">
        <p className="sheet-sub">{waitingForPostings ? 'Checking postings for additional skills…' : 'No additional skills to recommend for this route.'}</p>
      </div>
    );
  }
  return (
    <div>
      <details className="ticket-ranking">
        <summary>Why this order?</summary>
        {tickets[0].study && <p>These tickets are ranked for your selected career. Completed skills and checkpoints with outstanding prerequisites are excluded.</p>}
        <p>Skills supported by both your career path and postings come first. Ready CS foundations come before other path skills, and at least one ticket covers a foundation while one remains. Posting-only tools come last and need a sample of at least 30 postings. Reciprocal Rank Fusion combines path and posting ranks within the evidence groups.</p>
        <p>The research evaluated search rankings. Its effectiveness for career recommendations still needs user validation. <a href="https://doi.org/10.1145/1571941.1572114">Original SIGIR paper</a>.</p>
        <table>
          <caption className="sr-only">Inputs to the ticket ranking</caption>
          <thead><tr><th scope="col">Skill</th><th scope="col">Path order</th><th scope="col">Posting rank</th></tr></thead>
          <tbody>{tickets.map(t => <tr key={t.id}><th scope="row">{t.skill}</th>
            <td>{t.pathRank ?? '—'}</td><td>{t.marketRank ?? '—'}</td></tr>)}</tbody>
        </table>
        <p>A dash means the list contributed no rank.{!tickets[0].study && ' High-impact AI suggestions fill any open slots.'}</p>
      </details>
      <ol className="tickets" aria-label="Next skills to learn">
        {tickets.map((t, i) => (
          <Stub key={t.id} t={t} serial={i + 1} destination={destination} learnedOn={learned.get(t.id)}
            onToggle={onToggle} location={locationLabel} />
        ))}
      </ol>
      {waitingForPostings && (
        <p className="sheet-sub" role="status" style={{ marginTop: 10 }}>Checking real postings… tickets may switch to measured picks in a moment.</p>
      )}
    </div>
  );
}

/** Every skill on the route as a mini ticket: held, punched (learned) or still to collect. */
export function Wallet({ heldIds, learned, routeSkills }) {
  if (!routeSkills.length) return null;
  const items = routeSkills.map(({ id, label }) => {
    const state = learned.has(id) ? 'learned' : heldIds.has(id) ? 'held' : 'todo';
    return { label, id, state };
  });
  const held = items.filter(i => i.state !== 'todo').length;
  return (
    <div className="sheet sheet-pad">
      <div className="wallet-head">
        <h3>You hold <span className="num">{held} of {items.length}</span> tickets for this route</h3>
        <progress className="wallet-progress" aria-label="Skills held on this path" value={held} max={items.length} />
        <p>Blue: skills you have. Mint: punched since. Dashed: still to collect.</p>
      </div>
      <ul className="wallet">
        {items.map(i => (
          <li key={i.id} className={`mini${i.state === 'todo' ? '' : ` ${i.state}`}`}>
            <span className="dot" aria-hidden="true" />{i.label}
            <span className="sr-only">{i.state === 'held' ? ' (you have this)' : i.state === 'learned' ? ' (learned)' : ' (to learn)'}</span>
          </li>
        ))}
      </ul>
    </div>
  );
}
