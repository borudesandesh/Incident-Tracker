import { useState } from 'react';
import { loadSession, saveSession } from './api.js';
import AuthForm from './components/AuthForm.jsx';
import IncidentDetail from './components/IncidentDetail.jsx';
import IncidentForm from './components/IncidentForm.jsx';
import IncidentList from './components/IncidentList.jsx';

export default function App() {
  const [session, setSession] = useState(loadSession);
  const [view, setView] = useState({ name: 'list' });

  const signIn = (next) => {
    saveSession(next);
    setSession(next);
    setView({ name: 'list' });
  };

  if (!session) return <AuthForm onSuccess={signIn} />;

  const showList = () => setView({ name: 'list' });
  const openIncident = (id) => setView({ name: 'detail', id });

  return (
    <>
      <header>
        <button className="brand" onClick={showList}>Incident Tracker</button>
        <span>{session.user.name}</span>
        <button onClick={() => signIn(null)}>Log out</button>
      </header>
      <main>
        {view.name === 'list' && <IncidentList onOpen={openIncident} onNew={() => setView({ name: 'new' })} />}
        {view.name === 'new' && <IncidentForm onSaved={openIncident} onCancel={showList} />}
        {view.name === 'detail' && <IncidentDetail id={view.id} userId={session.user.id} onBack={showList} />}
      </main>
    </>
  );
}
