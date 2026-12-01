import { useState } from 'react';

export default function TicketEvidence({ id, skill }) {
  const key = 'skillmap.evidence.v1.' + id;
  const [url, setUrl] = useState('');
  const [note, setNote] = useState('');
  const [status, setStatus] = useState('');
  function open(event) {
    if (!event.currentTarget.open) return;
    try {
      const saved = JSON.parse(localStorage.getItem(key));
      setUrl(saved?.url ?? '');
      setNote(saved?.note ?? '');
      setStatus('');
    } catch { setStatus('Saved evidence could not be opened.'); }
  }
  function save(event) {
    event.preventDefault();
    const link = url.trim();
    if (link && !/^https?:\/\//i.test(link)) {
      setStatus('Use an http or https link.');
      return;
    }
    try {
      if (link || note.trim()) {
        localStorage.setItem(key, JSON.stringify({ url: link, note: note.trim() }));
        setStatus('Evidence saved on this device.');
      } else {
        localStorage.removeItem(key);
        setStatus('Evidence cleared.');
      }
    } catch { setStatus('Could not save evidence on this device. Copy your work before closing.'); }
  }
  return <details className="study-evidence" onToggle={open}>
    <summary>Checkpoint evidence</summary>
    <form onSubmit={save} aria-label={skill + ' evidence'}>
      <label>Repository or project URL<input type="url" maxLength={2048} value={url} onChange={e => setUrl(e.target.value)} /></label>
      <label>Reproduction steps and result<textarea rows={3} maxLength={4000} value={note} onChange={e => setNote(e.target.value)}
        placeholder={skill === 'Docker' ? 'From a clean checkout, run … Then check …' : 'How can someone repeat your checkpoint?'} /></label>
      <button className="btn btn-quiet">Save evidence</button>
      <span role="status">{status}</span>
    </form>
  </details>;
}
