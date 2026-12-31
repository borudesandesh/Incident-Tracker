import { useState } from 'react';
import { api } from '../api.js';

// Used both to report a new incident and to edit an existing one.
export default function IncidentForm({ incident, onSaved, onCancel }) {
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  async function submit(event) {
    event.preventDefault();
    const body = Object.fromEntries(new FormData(event.target));
    setBusy(true);
    setError('');
    try {
      const saved = await api(incident ? `/incidents/${incident._id}` : '/incidents', {
        method: incident ? 'PATCH' : 'POST',
        body,
      });
      onSaved(saved._id, saved);
    } catch (err) {
      setError(err.message);
      setBusy(false);
    }
  }

  return (
    <form onSubmit={submit} className="card">
      <h2>{incident ? 'Edit incident' : 'Report incident'}</h2>
      <label>Title<input name="title" required maxLength={120} defaultValue={incident?.title} /></label>
      <label>Affected service<input name="service" required maxLength={60} defaultValue={incident?.service} /></label>
      <label>Severity
        <select name="severity" defaultValue={incident?.severity ?? 'medium'}>
          {['low', 'medium', 'high', 'critical'].map((s) => <option key={s}>{s}</option>)}
        </select>
      </label>
      <label>Description<textarea name="description" required maxLength={4000} rows={5} defaultValue={incident?.description} /></label>
      {error && <p className="error" role="alert">{error}</p>}
      <div className="toolbar">
        <button className="primary" disabled={busy}>Save</button>
        <button type="button" onClick={onCancel}>Cancel</button>
      </div>
    </form>
  );
}
