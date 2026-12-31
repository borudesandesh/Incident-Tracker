import { useEffect, useState } from 'react';
import { api } from '../api.js';
import IncidentForm from './IncidentForm.jsx';

const ACTIONS = {
  open: [['investigating', 'Start investigating'], ['resolved', 'Resolve']],
  investigating: [['resolved', 'Resolve']],
  resolved: [['investigating', 'Reopen']],
};

export default function IncidentDetail({ id, userId, onBack }) {
  const [incident, setIncident] = useState(null);
  const [note, setNote] = useState('');
  const [error, setError] = useState('');
  const [editing, setEditing] = useState(false);

  useEffect(() => {
    api(`/incidents/${id}`).then(setIncident).catch((err) => setError(err.message));
  }, [id]);

  // Runs a request and shows its error, if any.
  async function run(action) {
    setError('');
    try {
      await action();
    } catch (err) {
      setError(err.message);
    }
  }

  const changeStatus = (status) =>
    run(async () => setIncident(await api(`/incidents/${id}/status`, { method: 'PATCH', body: { status } })));

  const addNote = (event) => {
    event.preventDefault();
    run(async () => {
      setIncident(await api(`/incidents/${id}/notes`, { method: 'POST', body: { message: note } }));
      setNote('');
    });
  };

  const remove = () => {
    if (!window.confirm('Delete this incident?')) return;
    run(async () => {
      await api(`/incidents/${id}`, { method: 'DELETE' });
      onBack();
    });
  };

  if (!incident) {
    return (
      <section>
        <button onClick={onBack}>Back</button>
        <p className={error ? 'error' : ''}>{error || 'Loading…'}</p>
      </section>
    );
  }

  if (editing) {
    return (
      <IncidentForm incident={incident} onCancel={() => setEditing(false)}
        onSaved={(_id, saved) => { setIncident(saved); setEditing(false); }} />
    );
  }

  return (
    <section>
      <button onClick={onBack}>Back</button>
      <article className="card">
        <h2>{incident.title}</h2>
        <p>
          <span className={`badge ${incident.severity}`}>{incident.severity}</span>{' '}
          <strong>{incident.status}</strong> · {incident.service} · reported by {incident.createdBy?.name}
        </p>
        <p className="description">{incident.description}</p>
        {incident.resolvedAt && <p>Resolved {new Date(incident.resolvedAt).toLocaleString()}</p>}
        <div className="toolbar">
          {ACTIONS[incident.status].map(([status, label]) => (
            <button key={status} className="primary" onClick={() => changeStatus(status)}>{label}</button>
          ))}
          <button onClick={() => setEditing(true)}>Edit</button>
          {incident.createdBy?._id === userId && <button onClick={remove}>Delete</button>}
        </div>
        {error && <p className="error" role="alert">{error}</p>}
      </article>
      <h3>Timeline</h3>
      {incident.timeline.length === 0 && <p>No updates yet.</p>}
      <ul className="timeline">
        {incident.timeline.map((entry) => (
          <li key={entry._id}>
            <small>{entry.author?.name} · {new Date(entry.createdAt).toLocaleString()}</small>
            <div>{entry.message}</div>
          </li>
        ))}
      </ul>
      <form onSubmit={addNote} className="toolbar">
        <input aria-label="Note" placeholder="Add an update" required maxLength={1000} value={note}
          onChange={(e) => setNote(e.target.value)} />
        <button className="primary">Add note</button>
      </form>
    </section>
  );
}
