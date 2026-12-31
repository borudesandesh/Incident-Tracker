import { useState } from 'react';
import { api } from '../api.js';

export default function AuthForm({ onSuccess }) {
  const [isRegister, setIsRegister] = useState(false);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  async function submit(event) {
    event.preventDefault();
    const body = Object.fromEntries(new FormData(event.target));
    setBusy(true);
    setError('');
    try {
      onSuccess(await api(`/auth/${isRegister ? 'register' : 'login'}`, { method: 'POST', body }));
    } catch (err) {
      setError(err.message);
      setBusy(false);
    }
  }

  return (
    <main className="auth">
      <h1>Incident Tracker</h1>
      <form onSubmit={submit} className="card">
        <h2>{isRegister ? 'Create account' : 'Log in'}</h2>
        {isRegister && <label>Name<input name="name" required maxLength={60} /></label>}
        <label>Email<input name="email" type="email" required /></label>
        <label>Password<input name="password" type="password" required minLength={8} maxLength={72} /></label>
        {error && <p className="error" role="alert">{error}</p>}
        <button className="primary" disabled={busy}>{isRegister ? 'Sign up' : 'Log in'}</button>
        <button type="button" className="link" onClick={() => { setIsRegister(!isRegister); setError(''); }}>
          {isRegister ? 'I already have an account' : 'Create an account'}
        </button>
      </form>
    </main>
  );
}
