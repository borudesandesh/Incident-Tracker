const STORAGE_KEY = 'incident-tracker-session';

export function loadSession() {
  try {
    return JSON.parse(localStorage.getItem(STORAGE_KEY));
  } catch {
    return null;
  }
}

export function saveSession(session) {
  if (session) localStorage.setItem(STORAGE_KEY, JSON.stringify(session));
  else localStorage.removeItem(STORAGE_KEY);
}

export async function api(path, { method = 'GET', body } = {}) {
  const token = loadSession()?.token;
  let res;
  try {
    res = await fetch(`/api${path}`, {
      method,
      headers: {
        ...(body && { 'Content-Type': 'application/json' }),
        ...(token && { Authorization: `Bearer ${token}` }),
      },
      body: body && JSON.stringify(body),
    });
  } catch {
    throw new Error('Cannot reach the server');
  }
  if (res.status === 204) return null;
  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    // An expired token on a protected route sends the user back to the login screen.
    if (res.status === 401 && token && !path.startsWith('/auth')) {
      saveSession(null);
      window.location.reload();
    }
    throw new Error(data.error ?? 'Request failed');
  }
  return data;
}
