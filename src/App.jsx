import React, { useState, useEffect, useMemo } from 'react';
import {
  CalendarClock,
  Compass,
  Plus,
  Sparkles,
  ShieldCheck,
  Edit3,
  Trash2,
  Bell,
  ListTodo,
  BarChart3,
  Users,
  RefreshCw,
  Server,
  LayoutDashboard,
} from 'lucide-react';
import { USER_MODELS, USER_TYPES, ENERGY_LEVELS, TIME_OF_DAY_OPTIONS } from './models/userModels.js';
import { createInitialTasks } from './data/sampleTasks.js';
import {
  sortTasksForUserModel,
  computePlannerWorkload,
  computeFlowFit,
  generateRecommendations,
  applyRecommendationToTasks,
  generateSummaryReport,
  getCurrentTimeOfDay,
  getTodayIso,
} from './engine/smartEngine.js';
import { api } from './api/client.js';
import InfographicLandingView from './components/InfographicLandingView.jsx';
import TaskModal from './components/TaskModal.jsx';
import RecommendationCard from './components/RecommendationCard.jsx';
import SummaryReportView from './components/SummaryReportView.jsx';
import UserModelInspectorView from './components/UserModelInspectorView.jsx';

const STORAGE_KEY = 'autonotask_pit_state_v1';

function createDefaultClientState() {
  return {
    activeUserType: USER_TYPES.STRUCTURED_PLANNER,
    tasks: createInitialTasks(),
    settingsByModel: {
      [USER_TYPES.STRUCTURED_PLANNER]: { ...USER_MODELS[USER_TYPES.STRUCTURED_PLANNER].defaultConfig },
      [USER_TYPES.ADAPTIVE_EXPLORER]: { ...USER_MODELS[USER_TYPES.ADAPTIVE_EXPLORER].defaultConfig },
    },
    handledKeys: [],
    autonomyLog: [
      {
        id: 'init-1',
        timestamp: new Date().toISOString(),
        action: 'manual',
        detail: 'Initialized sample workspace — no AI changes applied automatically.',
        userType: USER_TYPES.STRUCTURED_PLANNER,
      },
    ],
  };
}

function loadCachedState() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (parsed && Array.isArray(parsed.tasks)) {
        return parsed;
      }
    }
  } catch {
    // Fallback to defaults if storage is unavailable
  }
  return null;
}

export default function App() {
  const [state, setState] = useState(() => loadCachedState() || createDefaultClientState());
  const [backendStatus, setBackendStatus] = useState({ connected: false, storageMode: 'connecting' });
  const [activeTab, setActiveTab] = useState('overview'); // overview | workspace | report | models
  const [statusFilter, setStatusFilter] = useState('all'); // all | pending | completed
  const [modalOpen, setModalOpen] = useState(false);
  const [editingTask, setEditingTask] = useState(null);
  const [onDemandRequested, setOnDemandRequested] = useState(false);
  const [toast, setToast] = useState('');

  // Context for Adaptive Explorer flow matcher
  const [flowContext, setFlowContext] = useState(() => ({
    availableMinutes: 30,
    currentEnergy: 'medium',
    timeOfDay: getCurrentTimeOfDay(),
  }));

  useEffect(() => {
    let active = true;
    const cached = loadCachedState();

    api.getState()
      .then(async (res) => {
        if (!active) return;
        setBackendStatus({ connected: true, storageMode: res.storageMode || 'memory' });
        // If backend has default memory state while user already had local edits, sync them up
        if (res.storageMode === 'memory' && cached && cached.autonomyLog?.length > 1) {
          const synced = await api.syncState({ state: cached });
          if (active && synced?.state) setState(synced.state);
        } else if (res?.state) {
          setState(res.state);
        }
      })
      .catch(() => {
        if (!active) return;
        setBackendStatus({ connected: false, storageMode: 'local-cache' });
      });

    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch {
      // Ignore quota errors
    }
  }, [state]);

  const activeModel = USER_MODELS[state.activeUserType];
  const activeSettings = state.settingsByModel[state.activeUserType];
  const isPlanner = state.activeUserType === USER_TYPES.STRUCTURED_PLANNER;

  useEffect(() => {
    document.documentElement.style.setProperty('--accent', activeModel.accentColor);
    document.documentElement.style.setProperty('--accent-soft', activeModel.softBg);
  }, [activeModel]);

  const showToast = (msg) => {
    setToast(msg);
    setTimeout(() => {
      setToast((prev) => (prev === msg ? '' : prev));
    }, 3200);
  };

  const today = getTodayIso();

  const sortedTasks = useMemo(
    () =>
      sortTasksForUserModel(state.tasks, state.activeUserType, {
        today,
        ...flowContext,
      }),
    [state.tasks, state.activeUserType, today, flowContext]
  );

  const pendingTasks = useMemo(
    () => sortedTasks.filter((t) => t.status === 'pending'),
    [sortedTasks]
  );
  const completedTasks = useMemo(
    () => sortedTasks.filter((t) => t.status === 'completed'),
    [sortedTasks]
  );

  const visibleTasks = useMemo(() => {
    if (statusFilter === 'pending') return pendingTasks;
    if (statusFilter === 'completed') return completedTasks;
    return sortedTasks;
  }, [statusFilter, pendingTasks, completedTasks, sortedTasks]);

  const workload = useMemo(
    () => computePlannerWorkload(state.tasks, activeSettings.dailyCapacityMinutes, today),
    [state.tasks, activeSettings.dailyCapacityMinutes, today]
  );

  const recommendations = useMemo(() => {
    if (activeSettings.aiMode === 'on_demand' && !onDemandRequested) {
      return [];
    }
    return generateRecommendations({
      tasks: state.tasks,
      userType: state.activeUserType,
      context: { today, ...flowContext },
      settings: activeSettings,
      handledKeys: state.handledKeys,
    });
  }, [
    state.tasks,
    state.activeUserType,
    today,
    flowContext,
    activeSettings,
    state.handledKeys,
    onDemandRequested,
  ]);

  const summaryReport = useMemo(
    () => generateSummaryReport(state.tasks, state.activeUserType, state.autonomyLog),
    [state.tasks, state.activeUserType, state.autonomyLog]
  );

  const appendLog = (action, detail) => ({
    id: `log-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
    timestamp: new Date().toISOString(),
    action,
    detail,
    userType: state.activeUserType,
  });

  const handleSwitchUserType = (newType) => {
    setState((prev) => ({
      ...prev,
      activeUserType: newType,
    }));
    setOnDemandRequested(false);
    api.syncState({ activeUserType: newType })
      .then((res) => {
        if (res?.state) setState(res.state);
        setBackendStatus((s) => ({ ...s, connected: true }));
      })
      .catch(() => {});
    showToast(`Switched user model to ${USER_MODELS[newType].name}`);
  };

  const handleSaveTask = (taskForm) => {
    if (editingTask) {
      const targetId = editingTask.id;
      setState((prev) => ({
        ...prev,
        tasks: prev.tasks.map((t) =>
          t.id === targetId ? { ...t, ...taskForm, lastModifiedBy: 'user_manual' } : t
        ),
        autonomyLog: [appendLog('manual', `Edited task "${taskForm.title}"`), ...prev.autonomyLog],
      }));
      api.updateTask(targetId, taskForm)
        .then((res) => {
          if (res?.state) setState(res.state);
        })
        .catch(() => {});
      showToast('Task updated');
    } else {
      const tempId = `t-${Date.now()}`;
      const newTask = {
        ...taskForm,
        id: tempId,
        status: 'pending',
        daysPending: 0,
        createdAt: new Date().toISOString(),
        completedAt: null,
        source: 'user',
      };
      setState((prev) => ({
        ...prev,
        tasks: [newTask, ...prev.tasks],
        autonomyLog: [appendLog('manual', `Added task "${taskForm.title}"`), ...prev.autonomyLog],
      }));
      api.createTask(taskForm)
        .then((res) => {
          if (res?.state) setState(res.state);
        })
        .catch(() => {});
      showToast('Task added');
    }
    setModalOpen(false);
    setEditingTask(null);
  };

  const handleToggleComplete = (task) => {
    const nextStatus = task.status === 'completed' ? 'pending' : 'completed';
    setState((prev) => ({
      ...prev,
      tasks: prev.tasks.map((t) =>
        t.id === task.id
          ? {
              ...t,
              status: nextStatus,
              completedAt: nextStatus === 'completed' ? new Date().toISOString() : null,
            }
          : t
      ),
      autonomyLog: [
        appendLog(
          'manual',
          nextStatus === 'completed' ? `Completed "${task.title}"` : `Reopened "${task.title}"`
        ),
        ...prev.autonomyLog,
      ],
    }));
    api.updateTask(task.id, { status: nextStatus })
      .then((res) => {
        if (res?.state) setState(res.state);
      })
      .catch(() => {});
    showToast(nextStatus === 'completed' ? 'Marked completed!' : 'Moved back to pending');
  };

  const handleDeleteTask = (task) => {
    setState((prev) => ({
      ...prev,
      tasks: prev.tasks.filter((t) => t.id !== task.id),
      autonomyLog: [appendLog('manual', `Deleted task "${task.title}"`), ...prev.autonomyLog],
    }));
    api.deleteTask(task.id)
      .then((res) => {
        if (res?.state) setState(res.state);
      })
      .catch(() => {});
    showToast('Task deleted');
  };

  const handleAcceptRec = (rec) => {
    setState((prev) => ({
      ...prev,
      tasks: applyRecommendationToTasks(prev.tasks, rec, null),
      handledKeys: [...prev.handledKeys, rec.key],
      autonomyLog: [
        appendLog('accepted', `Accepted AI suggestion: ${rec.headline}`),
        ...prev.autonomyLog,
      ],
    }));
    api.decideRecommendation({ recommendation: rec, decision: 'accepted' })
      .then((res) => {
        if (res?.state) setState(res.state);
      })
      .catch(() => {});
    showToast('Suggestion accepted and applied');
  };

  const handleModifyRec = (rec, customPatch) => {
    setState((prev) => ({
      ...prev,
      tasks: applyRecommendationToTasks(prev.tasks, rec, customPatch),
      handledKeys: [...prev.handledKeys, rec.key],
      autonomyLog: [
        appendLog('modified', `Modified AI suggestion for "${rec.taskTitle}" before applying`),
        ...prev.autonomyLog,
      ],
    }));
    api.decideRecommendation({ recommendation: rec, decision: 'modified', customPatch })
      .then((res) => {
        if (res?.state) setState(res.state);
      })
      .catch(() => {});
    showToast('Applied your customized version');
  };

  const handleRejectRec = (rec, reason) => {
    setState((prev) => ({
      ...prev,
      handledKeys: [...prev.handledKeys, rec.key],
      autonomyLog: [
        appendLog('rejected', `Rejected AI suggestion for "${rec.taskTitle}" (${reason})`),
        ...prev.autonomyLog,
      ],
    }));
    api.decideRecommendation({ recommendation: rec, decision: 'rejected', reason })
      .then((res) => {
        if (res?.state) setState(res.state);
      })
      .catch(() => {});
    showToast('Suggestion rejected — tasks unchanged');
  };

  const handleUpdateSettings = (patch) => {
    setState((prev) => ({
      ...prev,
      settingsByModel: {
        ...prev.settingsByModel,
        [prev.activeUserType]: {
          ...prev.settingsByModel[prev.activeUserType],
          ...patch,
        },
      },
    }));
    api.syncState({ activeUserType: state.activeUserType, settingsPatch: patch })
      .then((res) => {
        if (res?.state) setState(res.state);
      })
      .catch(() => {});
    showToast('Preferences saved');
  };

  const handleResetDemo = () => {
    localStorage.removeItem(STORAGE_KEY);
    const fresh = createDefaultClientState();
    fresh.activeUserType = state.activeUserType;
    fresh.autonomyLog = [appendLog('manual', 'Reset workspace to initial sample dataset.')];
    setState(fresh);
    setOnDemandRequested(false);
    api.resetWorkspace()
      .then((res) => {
        if (res?.state) setState(res.state);
      })
      .catch(() => {});
    showToast('Sample dataset restored');
  };

  const handleCopyMarkdownReport = () => {
    const r = summaryReport;
    const lines = [
      `# AutonoTask Summary Report (${r.today})`,
      `**Active User Model:** ${activeModel.name} (${activeModel.personaName})`,
      '',
      '## Daily Overview',
      `- Completed Today: ${r.daily.completedTodayCount} tasks (${r.daily.focusMinutesToday} focus minutes)`,
      `- Overall Progress: ${r.daily.completedTotalCount}/${r.daily.totalCount} (${r.daily.completionRate}%)`,
      `- Pending Tasks: ${r.daily.pendingCount}`,
      '',
      '### Completed Today',
      ...(r.daily.completedTodayTasks.length > 0
        ? r.daily.completedTodayTasks.map((t) => `- [x] ${t.title} (${t.category}, ${t.estimatedMinutes}m)`)
        : ['- None completed today yet']),
      '',
      '## User Autonomy Metrics',
      `- Accepted AI as-is: ${r.autonomy.accepted}`,
      `- Modified by User before applying: ${r.autonomy.modified}`,
      `- Rejected by User: ${r.autonomy.rejected}`,
      `- Manual User Actions: ${r.autonomy.manual}`,
    ];
    navigator.clipboard?.writeText(lines.join('\n')).catch(() => {});
    showToast('Summary report copied to clipboard');
  };

  return (
    <div className="app-shell">
      <header className="app-header">
        <div className="brand-area">
          <div className="brand-icon" style={{ background: activeModel.accentColor }}>
            {isPlanner ? <CalendarClock size={22} /> : <Compass size={22} />}
          </div>
          <div>
            <h1 className="brand-title">AutonoTask — Smart To-Do Prototype</h1>
            <p className="brand-subtitle">
              Active User Model: <strong>{activeModel.name}</strong> • {activeModel.tagline}
            </p>
          </div>
        </div>

        <div className="header-controls">
          <span
            className={`badge ${backendStatus.connected ? 'badge-success' : 'badge-warning'}`}
            title="Full-stack Express API status"
          >
            <Server size={12} />
            {backendStatus.connected
              ? `API Online (${backendStatus.storageMode})`
              : 'Local Fallback'}
          </span>

          <div className="model-switcher" role="group" aria-label="Switch user type">
            <button
              type="button"
              className={`model-pill ${isPlanner ? 'active' : ''}`}
              onClick={() => handleSwitchUserType(USER_TYPES.STRUCTURED_PLANNER)}
            >
              <CalendarClock size={15} /> Structured Planner
            </button>
            <button
              type="button"
              className={`model-pill ${!isPlanner ? 'active' : ''}`}
              onClick={() => handleSwitchUserType(USER_TYPES.ADAPTIVE_EXPLORER)}
            >
              <Compass size={15} /> Adaptive Explorer
            </button>
          </div>

          <button
            type="button"
            className="btn btn-primary"
            onClick={() => {
              setEditingTask(null);
              setModalOpen(true);
            }}
          >
            <Plus size={16} /> Add Task
          </button>
        </div>
      </header>

      <nav className="nav-tabs" aria-label="Main sections">
        <button
          type="button"
          className={`nav-tab ${activeTab === 'overview' ? 'active' : ''}`}
          onClick={() => setActiveTab('overview')}
        >
          <LayoutDashboard size={16} /> Overview
        </button>
        <button
          type="button"
          className={`nav-tab ${activeTab === 'workspace' ? 'active' : ''}`}
          onClick={() => setActiveTab('workspace')}
        >
          <ListTodo size={16} /> Tasks & AI Assistant
        </button>
        <button
          type="button"
          className={`nav-tab ${activeTab === 'report' ? 'active' : ''}`}
          onClick={() => setActiveTab('report')}
        >
          <BarChart3 size={16} /> Summary Report
        </button>
        <button
          type="button"
          className={`nav-tab ${activeTab === 'models' ? 'active' : ''}`}
          onClick={() => setActiveTab('models')}
        >
          <Users size={16} /> User Models & Autonomy
        </button>
      </nav>

      {activeTab === 'overview' && (
        <InfographicLandingView
          tasks={state.tasks}
          autonomyLog={state.autonomyLog}
          backendStatus={backendStatus}
          activeUserType={state.activeUserType}
          onEnterWorkspace={(userType) => {
            if (userType && userType !== state.activeUserType) {
              handleSwitchUserType(userType);
            }
            setActiveTab('workspace');
          }}
          onOpenReport={() => setActiveTab('report')}
        />
      )}

      {activeTab === 'workspace' && (
        <div className="workspace-grid">
          {/* LEFT COLUMN: Adaptive Controls + Task List */}
          <div>
            {isPlanner ? (
              <div className="banner-model">
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 10 }}>
                  <div>
                    <strong style={{ fontSize: '0.95rem' }}>
                      Structured Planner View — Deadline & Capacity Monitor
                    </strong>
                    <div style={{ fontSize: '0.82rem', color: 'var(--text-muted)' }}>
                      Tasks are ranked by Due Date → Urgency/Importance → Priority. Reminder cadence:{' '}
                      <strong>{activeSettings.reminderCadence}</strong> ({activeSettings.preferredReminderTime}).
                    </div>
                  </div>
                  <span className={`badge ${workload.isOverloaded ? 'badge-high' : 'badge-success'}`}>
                    {workload.plannedMinutes} / {workload.dailyCapacityMinutes} mins today ({workload.utilization}%)
                  </span>
                </div>
                <div className="capacity-track">
                  <div
                    className="capacity-fill"
                    style={{
                      width: `${Math.min(100, workload.utilization)}%`,
                      background: workload.isOverloaded ? 'var(--danger)' : activeModel.accentColor,
                    }}
                  />
                </div>
                {workload.isOverloaded && (
                  <div style={{ fontSize: '0.8rem', color: 'var(--danger)', fontWeight: 600 }}>
                    Daily workload exceeds your {activeSettings.dailyCapacityMinutes}m capacity. Check the AI Assistant for an optional deferral suggestion.
                  </div>
                )}
              </div>
            ) : (
              <div className="banner-model">
                <strong style={{ fontSize: '0.95rem' }}>
                  Adaptive Explorer View — Right Now Flow Matcher
                </strong>
                <div style={{ fontSize: '0.82rem', color: 'var(--text-muted)' }}>
                  Tell the system your available pocket of time and energy; tasks automatically reorder by fit—no rigid deadline pressure.
                </div>
                <div className="flow-controls">
                  <div>
                    <span style={{ fontSize: '0.78rem', fontWeight: 700 }}>Available Time</span>
                    <div className="chip-group">
                      {[15, 30, 60, 120].map((mins) => (
                        <button
                          key={mins}
                          type="button"
                          className={`chip ${flowContext.availableMinutes === mins ? 'active' : ''}`}
                          onClick={() => setFlowContext((f) => ({ ...f, availableMinutes: mins }))}
                        >
                          {mins >= 120 ? '90m+' : `${mins}m`}
                        </button>
                      ))}
                    </div>
                  </div>
                  <div>
                    <span style={{ fontSize: '0.78rem', fontWeight: 700 }}>Current Energy</span>
                    <div className="chip-group">
                      {ENERGY_LEVELS.map((lvl) => (
                        <button
                          key={lvl}
                          type="button"
                          className={`chip ${flowContext.currentEnergy === lvl ? 'active' : ''}`}
                          onClick={() => setFlowContext((f) => ({ ...f, currentEnergy: lvl }))}
                        >
                          {lvl}
                        </button>
                      ))}
                    </div>
                  </div>
                  <div>
                    <span style={{ fontSize: '0.78rem', fontWeight: 700 }}>Time of Day</span>
                    <div className="chip-group">
                      {TIME_OF_DAY_OPTIONS.map((tod) => (
                        <button
                          key={tod}
                          type="button"
                          className={`chip ${flowContext.timeOfDay === tod ? 'active' : ''}`}
                          onClick={() => setFlowContext((f) => ({ ...f, timeOfDay: tod }))}
                        >
                          {tod}
                        </button>
                      ))}
                    </div>
                  </div>
                </div>
              </div>
            )}

            <div className="card">
              <div className="task-filters">
                <h2 className="section-title">
                  Tasks ({pendingTasks.length} pending • {completedTasks.length} completed)
                </h2>
                <div className="chip-group" style={{ marginTop: 0 }}>
                  {[
                    { key: 'all', label: `All (${sortedTasks.length})` },
                    { key: 'pending', label: `Pending (${pendingTasks.length})` },
                    { key: 'completed', label: `Completed (${completedTasks.length})` },
                  ].map((tab) => (
                    <button
                      key={tab.key}
                      type="button"
                      className={`chip ${statusFilter === tab.key ? 'active' : ''}`}
                      onClick={() => setStatusFilter(tab.key)}
                    >
                      {tab.label}
                    </button>
                  ))}
                </div>
              </div>

              {visibleTasks.length === 0 ? (
                <p style={{ color: 'var(--text-muted)', fontSize: '0.9rem' }}>
                  No tasks in this view. Click <strong>+ Add Task</strong> to create one.
                </p>
              ) : (
                visibleTasks.map((task) => {
                  const flowFit = !isPlanner && task.status === 'pending'
                    ? computeFlowFit(task, flowContext)
                    : null;

                  return (
                    <div
                      key={task.id}
                      className={`task-item ${task.status === 'completed' ? 'completed' : ''}`}
                    >
                      <input
                        type="checkbox"
                        className="task-check"
                        checked={task.status === 'completed'}
                        onChange={() => handleToggleComplete(task)}
                        aria-label={`Mark "${task.title}" as ${task.status === 'completed' ? 'pending' : 'completed'}`}
                      />
                      <div className="task-body">
                        <div className="task-title-row">
                          <h3 className="task-title">{task.title}</h3>
                          <div className="task-actions">
                            <button
                              type="button"
                              className="btn btn-sm"
                              onClick={() => {
                                setEditingTask(task);
                                setModalOpen(true);
                              }}
                              aria-label={`Edit ${task.title}`}
                            >
                              <Edit3 size={13} /> Edit
                            </button>
                            <button
                              type="button"
                              className="btn btn-danger-outline btn-sm"
                              onClick={() => handleDeleteTask(task)}
                              aria-label={`Delete ${task.title}`}
                            >
                              <Trash2 size={13} /> Delete
                            </button>
                          </div>
                        </div>

                        {task.description && <p className="task-desc">{task.description}</p>}

                        <div className="badge-row">
                          <span className="badge">{task.category}</span>
                          <span className="badge">{task.estimatedMinutes}m</span>

                          {isPlanner ? (
                            <>
                              <span className={`badge badge-${task.priority}`}>
                                {task.priority.toUpperCase()}
                              </span>
                              {task.dueDate && (
                                <span className={`badge ${task.dueDate < today && task.status === 'pending' ? 'badge-high' : ''}`}>
                                  Due {task.dueDate} {task.dueTime || ''}
                                </span>
                              )}
                              {task.urgent && task.important && (
                                <span className="badge badge-warning">Urgent & Important</span>
                              )}
                              {task.reminderSet && (
                                <span className="badge badge-accent">
                                  <Bell size={11} /> Reminder Set
                                </span>
                              )}
                            </>
                          ) : (
                            <>
                              <span className="badge">Energy: {task.energyRequired}</span>
                              <span className="badge">Best: {task.bestTimeOfDay}</span>
                              {flowFit && flowFit.reasons.slice(0, 2).map((reason) => (
                                <span key={reason} className="badge badge-accent">
                                  {reason}
                                </span>
                              ))}
                              {(task.daysPending >= 3 || task.recurring) && task.status === 'pending' && (
                                <span className="badge badge-warning">
                                  {task.recurring ? 'Recurring' : `Open ${task.daysPending}d`}
                                </span>
                              )}
                            </>
                          )}

                          {task.lastModifiedBy === 'ai_accepted' && (
                            <span className="badge badge-success">AI Accepted</span>
                          )}
                          {task.lastModifiedBy === 'user_modified_ai' && (
                            <span className="badge badge-accent">User-Modified AI</span>
                          )}
                        </div>
                      </div>
                    </div>
                  );
                })
              )}
            </div>
          </div>

          {/* RIGHT COLUMN: Advisory AI Assistant + Autonomy Log */}
          <div>
            <div className="card">
              <div className="section-header">
                <h2 className="section-title">
                  <Sparkles size={18} color={activeModel.accentColor} />
                  AI Assistant ({activeModel.name})
                </h2>
                <select
                  aria-label="AI Mode"
                  value={activeSettings.aiMode}
                  onChange={(e) => handleUpdateSettings({ aiMode: e.target.value })}
                  style={{
                    fontSize: '0.78rem',
                    padding: '4px 8px',
                    borderRadius: 8,
                    border: '1px solid var(--border)',
                  }}
                >
                  <option value="active">Active</option>
                  <option value="on_demand">On-Demand</option>
                  <option value="paused">Paused</option>
                </select>
              </div>

              <div className="autonomy-banner">
                <ShieldCheck size={16} style={{ flexShrink: 0, marginTop: 2 }} />
                <span>
                  <strong>User Autonomy Guarantee:</strong> Suggestions never auto-modify your tasks. You choose to <strong>Accept</strong>, <strong>Modify</strong>, or <strong>Reject</strong>.
                </span>
              </div>

              {activeSettings.aiMode === 'paused' ? (
                <div style={{ fontSize: '0.86rem', color: 'var(--text-muted)' }}>
                  AI suggestions are <strong>Paused</strong>. You are running in 100% manual mode.
                </div>
              ) : activeSettings.aiMode === 'on_demand' && !onDemandRequested ? (
                <div>
                  <p style={{ fontSize: '0.85rem', color: 'var(--text-muted)', marginTop: 0 }}>
                    On-Demand Mode is active—the assistant waits until you ask for ideas.
                  </p>
                  <button
                    type="button"
                    className="btn btn-primary btn-sm"
                    onClick={() => setOnDemandRequested(true)}
                  >
                    <RefreshCw size={14} /> Ask Assistant for Suggestions
                  </button>
                </div>
              ) : recommendations.length === 0 ? (
                <p style={{ fontSize: '0.86rem', color: 'var(--text-muted)', margin: 0 }}>
                  All current suggestions have been handled or no new suggestions apply right now.
                </p>
              ) : (
                recommendations.map((rec) => (
                  <RecommendationCard
                    key={rec.id}
                    recommendation={rec}
                    task={state.tasks.find((t) => t.id === rec.taskId)}
                    onAccept={handleAcceptRec}
                    onModify={handleModifyRec}
                    onReject={handleRejectRec}
                  />
                ))
              )}
            </div>

            <div className="card">
              <div className="section-header" style={{ marginBottom: 8 }}>
                <h3 className="section-title" style={{ fontSize: '0.96rem' }}>
                  <ShieldCheck size={17} color="var(--success)" /> Autonomy & Decision Log
                </h3>
                <span className="badge">{state.autonomyLog.length} events</span>
              </div>
              <ul className="log-list">
                {state.autonomyLog.slice(0, 10).map((entry) => (
                  <li key={entry.id} className="log-item">
                    <span>{entry.detail}</span>
                    <span
                      className={`badge ${
                        entry.action === 'rejected'
                          ? 'badge-high'
                          : entry.action === 'modified'
                          ? 'badge-accent'
                          : entry.action === 'accepted'
                          ? 'badge-success'
                          : ''
                      }`}
                    >
                      {entry.action}
                    </span>
                  </li>
                ))}
              </ul>
            </div>
          </div>
        </div>
      )}

      {activeTab === 'report' && (
        <SummaryReportView
          report={summaryReport}
          onCopyMarkdown={handleCopyMarkdownReport}
        />
      )}

      {activeTab === 'models' && (
        <UserModelInspectorView
          activeUserType={state.activeUserType}
          onSelectUserType={handleSwitchUserType}
          settings={activeSettings}
          onUpdateSettings={handleUpdateSettings}
          onResetDemo={handleResetDemo}
        />
      )}

      <TaskModal
        isOpen={modalOpen}
        onClose={() => {
          setModalOpen(false);
          setEditingTask(null);
        }}
        onSave={handleSaveTask}
        initialTask={editingTask}
        userType={state.activeUserType}
      />

      {toast && <div className="toast" role="status">{toast}</div>}
    </div>
  );
}
