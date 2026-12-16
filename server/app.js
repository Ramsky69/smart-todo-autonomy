import express from 'express';
import { USER_MODELS } from '../src/models/userModels.js';
import {
  generateRecommendations,
  applyRecommendationToTasks,
  generateSummaryReport,
  getTodayIso,
} from '../src/engine/smartEngine.js';
import {
  createDefaultState,
  getStorageMode,
  loadWorkspaceState,
  saveWorkspaceState,
} from './storage.js';

const app = express();
app.use(express.json({ limit: '1mb' }));

function getWorkspaceId(req) {
  const raw = req.headers['x-workspace-id'];
  if (typeof raw === 'string' && /^[a-zA-Z0-9_-]{1,64}$/.test(raw.trim())) {
    return raw.trim();
  }
  return 'default';
}

function makeLogEntry(action, detail, userType) {
  return {
    id: `log-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
    timestamp: new Date().toISOString(),
    action,
    detail,
    userType,
  };
}

app.get('/api/health', (_req, res) => {
  res.json({
    ok: true,
    storageMode: getStorageMode(),
    timestamp: new Date().toISOString(),
  });
});

app.get('/api/state', async (req, res, next) => {
  try {
    const workspaceId = getWorkspaceId(req);
    const state = await loadWorkspaceState(workspaceId);
    res.json({ state, storageMode: getStorageMode(), workspaceId });
  } catch (err) {
    next(err);
  }
});

app.put('/api/state', async (req, res, next) => {
  try {
    const workspaceId = getWorkspaceId(req);
    const current = await loadWorkspaceState(workspaceId);
    const body = req.body || {};

    let nextState = current;
    if (body.state && Array.isArray(body.state.tasks)) {
      nextState = body.state;
    } else {
      const nextUserType = body.activeUserType && USER_MODELS[body.activeUserType]
        ? body.activeUserType
        : current.activeUserType;
      const nextSettingsByModel = { ...current.settingsByModel };
      if (body.settingsPatch && nextSettingsByModel[nextUserType]) {
        nextSettingsByModel[nextUserType] = {
          ...nextSettingsByModel[nextUserType],
          ...body.settingsPatch,
        };
      }
      nextState = {
        ...current,
        activeUserType: nextUserType,
        settingsByModel: nextSettingsByModel,
      };
    }

    await saveWorkspaceState(workspaceId, nextState);
    res.json({ state: nextState, storageMode: getStorageMode() });
  } catch (err) {
    next(err);
  }
});

app.post('/api/tasks', async (req, res, next) => {
  try {
    const workspaceId = getWorkspaceId(req);
    const current = await loadWorkspaceState(workspaceId);
    const body = req.body || {};
    const title = String(body.title || '').trim();
    if (!title) {
      return res.status(400).json({ error: 'Task title is required.' });
    }

    const newTask = {
      id: `t-${Date.now()}-${Math.random().toString(36).slice(2, 5)}`,
      title,
      description: String(body.description || '').trim(),
      category: body.category || 'Academic',
      priority: body.priority || 'medium',
      urgent: Boolean(body.urgent),
      important: body.important !== undefined ? Boolean(body.important) : true,
      dueDate: body.dueDate || getTodayIso(),
      dueTime: body.dueTime || '17:00',
      estimatedMinutes: Math.max(5, Number(body.estimatedMinutes) || 30),
      energyRequired: body.energyRequired || 'medium',
      bestTimeOfDay: body.bestTimeOfDay || 'afternoon',
      recurring: Boolean(body.recurring),
      daysPending: 0,
      status: 'pending',
      createdAt: new Date().toISOString(),
      completedAt: null,
      source: 'user',
    };

    const nextState = {
      ...current,
      tasks: [newTask, ...current.tasks],
      autonomyLog: [
        makeLogEntry('manual', `Added task "${newTask.title}"`, current.activeUserType),
        ...current.autonomyLog,
      ],
    };

    await saveWorkspaceState(workspaceId, nextState);
    res.status(201).json({ state: nextState, task: newTask });
  } catch (err) {
    next(err);
  }
});

app.patch('/api/tasks/:id', async (req, res, next) => {
  try {
    const workspaceId = getWorkspaceId(req);
    const current = await loadWorkspaceState(workspaceId);
    const { id } = req.params;
    const existing = current.tasks.find((t) => t.id === id);
    if (!existing) {
      return res.status(404).json({ error: 'Task not found.' });
    }

    const patch = req.body || {};
    const nextStatus = patch.status ?? existing.status;
    let completedAt = existing.completedAt;
    if (patch.status && patch.status !== existing.status) {
      completedAt = nextStatus === 'completed' ? new Date().toISOString() : null;
    }

    const updatedTask = {
      ...existing,
      ...patch,
      id: existing.id,
      estimatedMinutes: patch.estimatedMinutes !== undefined
        ? Math.max(5, Number(patch.estimatedMinutes) || 15)
        : existing.estimatedMinutes,
      completedAt,
      lastModifiedBy: 'user_manual',
    };

    let detail = `Edited task "${updatedTask.title}"`;
    if (patch.status && patch.status !== existing.status) {
      detail = nextStatus === 'completed'
        ? `Completed "${updatedTask.title}"`
        : `Reopened "${updatedTask.title}"`;
    }

    const nextState = {
      ...current,
      tasks: current.tasks.map((t) => (t.id === id ? updatedTask : t)),
      autonomyLog: [
        makeLogEntry('manual', detail, current.activeUserType),
        ...current.autonomyLog,
      ],
    };

    await saveWorkspaceState(workspaceId, nextState);
    res.json({ state: nextState, task: updatedTask });
  } catch (err) {
    next(err);
  }
});

app.delete('/api/tasks/:id', async (req, res, next) => {
  try {
    const workspaceId = getWorkspaceId(req);
    const current = await loadWorkspaceState(workspaceId);
    const { id } = req.params;
    const existing = current.tasks.find((t) => t.id === id);
    if (!existing) {
      return res.status(404).json({ error: 'Task not found.' });
    }

    const nextState = {
      ...current,
      tasks: current.tasks.filter((t) => t.id !== id),
      autonomyLog: [
        makeLogEntry('manual', `Deleted task "${existing.title}"`, current.activeUserType),
        ...current.autonomyLog,
      ],
    };

    await saveWorkspaceState(workspaceId, nextState);
    res.json({ state: nextState });
  } catch (err) {
    next(err);
  }
});

app.post('/api/recommendations/query', async (req, res, next) => {
  try {
    const workspaceId = getWorkspaceId(req);
    const current = await loadWorkspaceState(workspaceId);
    const body = req.body || {};
    const userType = body.userType || current.activeUserType;
    const settings = current.settingsByModel[userType] || USER_MODELS[userType].defaultConfig;

    const recommendations = generateRecommendations({
      tasks: current.tasks,
      userType,
      context: { today: getTodayIso(), ...(body.context || {}) },
      settings,
      handledKeys: current.handledKeys,
    });

    res.json({ recommendations, storageMode: getStorageMode() });
  } catch (err) {
    next(err);
  }
});

app.post('/api/recommendations/decide', async (req, res, next) => {
  try {
    const workspaceId = getWorkspaceId(req);
    const current = await loadWorkspaceState(workspaceId);
    const { recommendation, decision, customPatch, reason } = req.body || {};

    if (!recommendation || !['accepted', 'modified', 'rejected'].includes(decision)) {
      return res.status(400).json({ error: 'Invalid recommendation decision payload.' });
    }

    let nextTasks = current.tasks;
    let detail = '';

    if (decision === 'accepted') {
      nextTasks = applyRecommendationToTasks(current.tasks, recommendation, null);
      detail = `Accepted AI suggestion: ${recommendation.headline}`;
    } else if (decision === 'modified') {
      nextTasks = applyRecommendationToTasks(current.tasks, recommendation, customPatch || {});
      detail = `Modified AI suggestion for "${recommendation.taskTitle}" before applying`;
    } else {
      detail = `Rejected AI suggestion for "${recommendation.taskTitle}" (${reason || 'User choice'})`;
    }

    const nextState = {
      ...current,
      tasks: nextTasks,
      handledKeys: current.handledKeys.includes(recommendation.key)
        ? current.handledKeys
        : [...current.handledKeys, recommendation.key],
      autonomyLog: [
        makeLogEntry(decision, detail, current.activeUserType),
        ...current.autonomyLog,
      ],
    };

    await saveWorkspaceState(workspaceId, nextState);
    res.json({ state: nextState });
  } catch (err) {
    next(err);
  }
});

app.get('/api/report', async (req, res, next) => {
  try {
    const workspaceId = getWorkspaceId(req);
    const current = await loadWorkspaceState(workspaceId);
    const report = generateSummaryReport(
      current.tasks,
      current.activeUserType,
      current.autonomyLog
    );
    res.json({ report, storageMode: getStorageMode() });
  } catch (err) {
    next(err);
  }
});

app.post('/api/reset', async (req, res, next) => {
  try {
    const workspaceId = getWorkspaceId(req);
    const current = await loadWorkspaceState(workspaceId);
    const fresh = createDefaultState(current.activeUserType);
    fresh.autonomyLog = [
      makeLogEntry('manual', 'Reset workspace to initial sample dataset.', current.activeUserType),
    ];
    await saveWorkspaceState(workspaceId, fresh);
    res.json({ state: fresh, storageMode: getStorageMode() });
  } catch (err) {
    next(err);
  }
});

app.use((err, _req, res, _next) => {
  console.error('API Error:', err);
  res.status(500).json({ error: err.message || 'Internal server error' });
});

export default app;
