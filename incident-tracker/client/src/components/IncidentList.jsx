import { useEffect, useState } from 'react';
import { api } from '../api.js';

export default function IncidentList({ onOpen, onNew }) {
  const [filters, setFilters] = useState({ status: '', severity: '', search: '', page: 1 });
  const [data, setData] = useState(null);
  const [stats, setStats] = useState(null);
  const [error, setError] = useState('');

  useEffect(() => {
    api('/incidents/stats').then(setStats).catch((err) => setError(err.message));
  }, []);

  useEffect(() => {
    let stale = false; // ignore replies that arrive after the filters changed again
    const query = new URLSearchParams(filters).toString();
    api(`/incidents?${query}`)
      .then((result) => { if (!stale) { setData(result); setError(''); } })
      .catch((err) => { if (!stale) setError(err.message); });
    return () => { stale = true; };
  }, [filters]);

  const update = (field, value) => setFilters((f) => ({ ...f, [field]: value, page: 1 }));

  return (
    <section>
      {stats && (
        <div className="stats">
          {Object.entries(stats).map(([status, count]) => (
            <div key={status} className="card"><strong>{count}</strong>{status}</div>
          ))}
        </div>
      )}
      <div className="toolbar">
        <input aria-label="Search" placeholder="Search title or service" value={filters.search}
          onChange={(e) => update('search', e.target.value)} />
        <select aria-label="Status" value={filters.status} onChange={(e) => update('status', e.target.value)}>
          <option value="">All statuses</option>
          {['open', 'investigating', 'resolved'].map((s) => <option key={s}>{s}</option>)}
        </select>
        <select aria-label="Severity" value={filters.severity} onChange={(e) => update('severity', e.target.value)}>
          <option value="">All severities</option>
          {['low', 'medium', 'high', 'critical'].map((s) => <option key={s}>{s}</option>)}
        </select>
        <button className="primary" onClick={onNew}>Report incident</button>
      </div>
      {error && <p className="error" role="alert">{error}</p>}
      {!data && !error && <p>Loading…</p>}
      {data?.items.length === 0 && <p>No incidents found.</p>}
      {data?.items.map((item) => (
        <button key={item._id} className="card row" onClick={() => onOpen(item._id)}>
          <span className={`badge ${item.severity}`}>{item.severity}</span>
          <span className="title">{item.title}</span>
          <span>{item.service}</span>
          <span>{item.status}</span>
          <time>{new Date(item.createdAt).toLocaleDateString()}</time>
        </button>
      ))}
      {data && data.pages > 1 && (
        <div className="toolbar">
          <button disabled={data.page <= 1} onClick={() => setFilters((f) => ({ ...f, page: f.page - 1 }))}>Previous</button>
          <span>Page {data.page} of {data.pages}</span>
          <button disabled={data.page >= data.pages} onClick={() => setFilters((f) => ({ ...f, page: f.page + 1 }))}>Next</button>
        </div>
      )}
    </section>
  );
}
