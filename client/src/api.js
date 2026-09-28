const API = '/api/users';

async function request(url, options = {}) {
  const res = await fetch(url, {
    credentials: 'include',
    headers: { 'Content-Type': 'application/json' },
    ...options,
  });

  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(data.message || 'Error en la petición');
  return data;
}

export const api = {
  register: (body) => request(`${API}/register`, { method: 'POST', body: JSON.stringify(body) }),
  login:    (body) => request(`${API}/login`,    { method: 'POST', body: JSON.stringify(body) }),
  logout:   ()     => request(`${API}/logout`,   { method: 'POST' }),
  me:       ()     => request(`${API}/me`),
  updateProfile:  (body) => request(`${API}/me`,          { method: 'PUT', body: JSON.stringify(body) }),
  changePassword: (body) => request(`${API}/me/password`, { method: 'PUT', body: JSON.stringify(body) }),
};