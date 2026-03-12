const BASE = '/api';

async function request(method, path, body) {
  const res = await fetch(`${BASE}${path}`, {
    method,
    headers: body ? { 'Content-Type': 'application/json' } : {},
    body: body ? JSON.stringify(body) : undefined,
  });
  const data = await res.json();
  if (!res.ok) throw new Error(data.error || 'Request failed');
  return data;
}

export const loginOrRegister = (username) =>
  request('POST', '/users', { username });

export const getUsers = () => request('GET', '/users');

export const getTasks = (userId) =>
  request('GET', `/tasks?userId=${userId}`);

export const createTask = (task) =>
  request('POST', '/tasks', task);

export const updateTask = (id, updates) =>
  request('PUT', `/tasks/${id}`, updates);

export const deleteTask = (id) =>
  request('DELETE', `/tasks/${id}`);

export const transferTask = (id, toUserId) =>
  request('POST', `/tasks/${id}/transfer`, { toUserId });
