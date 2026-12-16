const WORKSPACE_ID_KEY = 'autonotask_workspace_id_v1';

export function getOrCreateWorkspaceId() {
  try {
    let id = localStorage.getItem(WORKSPACE_ID_KEY);
    if (!id || !/^[a-zA-Z0-9_-]{4,64}$/.test(id)) {
      id = `ws-${Math.random().toString(36).slice(2, 10)}`;
      localStorage.setItem(WORKSPACE_ID_KEY, id);
    }
    return id;
  } catch {
    return 'default';
  }
}

async function request(path, options = {}) {
  const workspaceId = getOrCreateWorkspaceId();
  const res = await fetch(path, {
    ...options,
    headers: {
      'Content-Type': 'application/json',
      'x-workspace-id': workspaceId,
      ...(options.headers || {}),
    },
  });
  if (!res.ok) {
    const errBody = await res.json().catch(() => ({}));
    throw new Error(errBody.error || `Request failed (${res.status})`);
  }
  return res.json();
}

export const api = {
  getState: () => request('/api/state'),
  syncState: (payload) =>
    request('/api/state', { method: 'PUT', body: JSON.stringify(payload) }),
  createTask: (taskForm) =>
    request('/api/tasks', { method: 'POST', body: JSON.stringify(taskForm) }),
  updateTask: (id, patch) =>
    request(`/api/tasks/${encodeURIComponent(id)}`, {
      method: 'PATCH',
      body: JSON.stringify(patch),
    }),
  deleteTask: (id) =>
    request(`/api/tasks/${encodeURIComponent(id)}`, { method: 'DELETE' }),
  decideRecommendation: (payload) =>
    request('/api/recommendations/decide', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),
  resetWorkspace: () => request('/api/reset', { method: 'POST' }),
};
