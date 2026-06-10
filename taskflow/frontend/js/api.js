const API_URL = '/api';

function getToken() {
  return localStorage.getItem('taskflow_token');
}

function getUser() {
  const u = localStorage.getItem('taskflow_user');
  return u ? JSON.parse(u) : null;
}

function setSession(token, user) {
  localStorage.setItem('taskflow_token', token);
  localStorage.setItem('taskflow_user', JSON.stringify(user));
}

function clearSession() {
  localStorage.removeItem('taskflow_token');
  localStorage.removeItem('taskflow_user');
}

async function apiFetch(path, options = {}) {
  const token = getToken();
  const res = await fetch(API_URL + path, {
    ...options,
    headers: {
      'Content-Type': 'application/json',
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
      ...options.headers,
    },
    body: options.body ? JSON.stringify(options.body) : undefined,
  });

  const data = await res.json();
  if (!res.ok) throw new Error(data.error || 'Erro desconhecido');
  return data;
}

const api = {
  auth: {
    login: (email, password) => apiFetch('/auth/login', { method: 'POST', body: { email, password } }),
    register: (name, email, password, role, cargo) => apiFetch('/auth/register', { method: 'POST', body: { name, email, password, role, cargo } }),
  },
  projects: {
    list: () => apiFetch('/projects'),
    get: (id) => apiFetch(`/projects/${id}`),
    create: (name, description) => apiFetch('/projects', { method: 'POST', body: { name, description } }),
    addMember: (projectId, email, role) => apiFetch(`/projects/${projectId}/members`, { method: 'POST', body: { email, role } }),
    removeMember: (projectId, userId) => apiFetch(`/projects/${projectId}/members/${userId}`, { method: 'DELETE' }),
  },
  tasks: {
    list: (projectId) => apiFetch(`/tasks/project/${projectId}`),
    create: (projectId, data) => apiFetch(`/tasks/project/${projectId}`, { method: 'POST', body: data }),
    updateStatus: (id, status) => apiFetch(`/tasks/${id}/status`, { method: 'PATCH', body: { status } }),
    update: (id, data) => apiFetch(`/tasks/${id}`, { method: 'PUT', body: data }),
    delete: (id) => apiFetch(`/tasks/${id}`, { method: 'DELETE' }),
  },
  users: {
    me: () => apiFetch('/users/me'),
    search: (email) => apiFetch(`/users/search?email=${encodeURIComponent(email)}`),
  },
};
