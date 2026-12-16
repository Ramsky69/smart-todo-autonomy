import { describe, it, expect, beforeAll, afterAll } from 'vitest';
import http from 'node:http';
import app from './app.js';

let server;
let baseUrl;
const headers = {
  'Content-Type': 'application/json',
  'x-workspace-id': 'test-ws-1',
};

beforeAll(async () => {
  await new Promise((resolve) => {
    server = http.createServer(app);
    server.listen(0, '127.0.0.1', () => {
      const addr = server.address();
      baseUrl = `http://127.0.0.1:${addr.port}`;
      resolve();
    });
  });
});

afterAll(async () => {
  await new Promise((resolve) => server.close(resolve));
});

describe('AutonoTask Express Backend API', () => {
  it('returns health status and initial workspace state', async () => {
    const healthRes = await fetch(`${baseUrl}/api/health`);
    expect(healthRes.status).toBe(200);
    const health = await healthRes.json();
    expect(health.ok).toBe(true);
    expect(health.storageMode).toBe('memory');

    const stateRes = await fetch(`${baseUrl}/api/state`, { headers });
    expect(stateRes.status).toBe(200);
    const data = await stateRes.json();
    expect(data.state.tasks.length).toBeGreaterThanOrEqual(8);
  });

  it('supports task CRUD (create, toggle complete, edit, delete)', async () => {
    const createRes = await fetch(`${baseUrl}/api/tasks`, {
      method: 'POST',
      headers,
      body: JSON.stringify({ title: 'API Created Task', estimatedMinutes: 25, priority: 'high' }),
    });
    expect(createRes.status).toBe(201);
    const created = await createRes.json();
    expect(created.task.title).toBe('API Created Task');

    const patchRes = await fetch(`${baseUrl}/api/tasks/${created.task.id}`, {
      method: 'PATCH',
      headers,
      body: JSON.stringify({ status: 'completed' }),
    });
    expect(patchRes.status).toBe(200);
    const patched = await patchRes.json();
    expect(patched.task.status).toBe('completed');
    expect(patched.task.completedAt).toBeTruthy();

    const delRes = await fetch(`${baseUrl}/api/tasks/${created.task.id}`, {
      method: 'DELETE',
      headers,
    });
    expect(delRes.status).toBe(200);
    const deleted = await delRes.json();
    expect(deleted.state.tasks.some((t) => t.id === created.task.id)).toBe(false);
  }, 15000);

  it('queries recommendations and applies modify/reject decisions without auto-imposition', async () => {
    const queryRes = await fetch(`${baseUrl}/api/recommendations/query`, {
      method: 'POST',
      headers,
      body: JSON.stringify({ userType: 'structured_planner', context: {} }),
    });
    expect(queryRes.status).toBe(200);
    const { recommendations } = await queryRes.json();
    expect(recommendations.length).toBeGreaterThan(0);

    const rec = recommendations[0];
    const modRes = await fetch(`${baseUrl}/api/recommendations/decide`, {
      method: 'POST',
      headers,
      body: JSON.stringify({
        recommendation: rec,
        decision: 'modified',
        customPatch: { priority: 'low', estimatedMinutes: 40 },
      }),
    });
    expect(modRes.status).toBe(200);
    const modData = await modRes.json();
    const updatedTask = modData.state.tasks.find((t) => t.id === rec.taskId);
    expect(updatedTask.priority).toBe('low');
    expect(updatedTask.estimatedMinutes).toBe(40);
    expect(updatedTask.lastModifiedBy).toBe('user_modified_ai');

    const reportRes = await fetch(`${baseUrl}/api/report`, { headers });
    expect(reportRes.status).toBe(200);
    const { report } = await reportRes.json();
    expect(report.autonomy.modified).toBeGreaterThanOrEqual(1);
  });
});
