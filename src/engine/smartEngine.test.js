import { describe, it, expect } from 'vitest';
import {
  USER_TYPES,
} from '../models/userModels.js';
import {
  sortTasksForUserModel,
  computePlannerWorkload,
  generateRecommendations,
  applyRecommendationToTasks,
  generateSummaryReport,
  getTodayIso,
} from './smartEngine.js';

function makeSampleTasks(today = '2026-12-09') {
  return [
    {
      id: 'a',
      title: 'Urgent Essay',
      category: 'Academic',
      priority: 'medium',
      urgent: true,
      important: true,
      dueDate: today,
      dueTime: '17:00',
      estimatedMinutes: 240,
      energyRequired: 'high',
      bestTimeOfDay: 'morning',
      recurring: false,
      daysPending: 1,
      status: 'pending',
      completedAt: null,
    },
    {
      id: 'b',
      title: 'Quick Desk Clean',
      category: 'Personal',
      priority: 'low',
      urgent: false,
      important: false,
      dueDate: today,
      dueTime: '20:00',
      estimatedMinutes: 15,
      energyRequired: 'low',
      bestTimeOfDay: 'afternoon',
      recurring: true,
      daysPending: 4,
      status: 'pending',
      completedAt: null,
    },
    {
      id: 'c',
      title: 'Deep Reading',
      category: 'Academic',
      priority: 'high',
      urgent: false,
      important: true,
      dueDate: '2026-12-10',
      dueTime: '10:00',
      estimatedMinutes: 180,
      energyRequired: 'high',
      bestTimeOfDay: 'morning',
      recurring: false,
      daysPending: 1,
      status: 'pending',
      completedAt: null,
    },
    {
      id: 'd',
      title: 'Finished Quiz',
      category: 'Academic',
      priority: 'medium',
      urgent: false,
      important: true,
      dueDate: today,
      dueTime: '11:00',
      estimatedMinutes: 20,
      energyRequired: 'low',
      bestTimeOfDay: 'morning',
      recurring: false,
      daysPending: 0,
      status: 'completed',
      completedAt: `${today}T10:30:00`,
    },
  ];
}

describe('Smart To-Do User Modeling & Autonomy Engine', () => {
  const today = '2026-12-09';

  it('sorts tasks differently for Structured Planner vs Adaptive Explorer', () => {
    const tasks = makeSampleTasks(today);

    const plannerOrder = sortTasksForUserModel(tasks, USER_TYPES.STRUCTURED_PLANNER, { today });
    expect(plannerOrder[0].id).toBe('a'); // Due today + urgent + important comes first

    const explorerOrder = sortTasksForUserModel(tasks, USER_TYPES.ADAPTIVE_EXPLORER, {
      today,
      availableMinutes: 20,
      currentEnergy: 'low',
      timeOfDay: 'afternoon',
    });
    expect(explorerOrder[0].id).toBe('b'); // 15m low-energy afternoon task matches best
  });

  it('detects planner overload and suggests deferral without auto-mutating tasks', () => {
    const tasks = makeSampleTasks(today);
    const workload = computePlannerWorkload(tasks, 200, today);
    expect(workload.isOverloaded).toBe(true);
    expect(workload.plannedMinutes).toBe(255);

    const recs = generateRecommendations({
      tasks,
      userType: USER_TYPES.STRUCTURED_PLANNER,
      context: { today },
      settings: { dailyCapacityMinutes: 200, reminderCadence: 'proactive', aiMode: 'active' },
    });

    expect(recs.some((r) => r.type === 'prioritize')).toBe(true);
    expect(recs.some((r) => r.type === 'defer')).toBe(true);
    // Original tasks remain untouched until user explicitly accepts or modifies
    expect(tasks.find((t) => t.id === 'b').dueDate).toBe(today);
  });

  it('generates context-fit and drift recommendations for Adaptive Explorer', () => {
    const tasks = makeSampleTasks(today);
    const recs = generateRecommendations({
      tasks,
      userType: USER_TYPES.ADAPTIVE_EXPLORER,
      context: { today, availableMinutes: 20, currentEnergy: 'low', timeOfDay: 'afternoon' },
      settings: { aiMode: 'active' },
    });

    expect(recs.some((r) => r.type === 'flow_match')).toBe(true);
    expect(recs.some((r) => r.type === 'drift_nudge')).toBe(true);
  });

  it('respects paused AI mode and supports custom user modification before applying', () => {
    const tasks = makeSampleTasks(today);
    const pausedRecs = generateRecommendations({
      tasks,
      userType: USER_TYPES.STRUCTURED_PLANNER,
      context: { today },
      settings: { aiMode: 'paused' },
    });
    expect(pausedRecs).toEqual([]);

    const recs = generateRecommendations({
      tasks,
      userType: USER_TYPES.STRUCTURED_PLANNER,
      context: { today },
      settings: { dailyCapacityMinutes: 200, aiMode: 'active' },
    });
    const deferRec = recs.find((r) => r.type === 'defer');
    const updated = applyRecommendationToTasks(tasks, deferRec, { dueDate: '2026-12-12', priority: 'medium' });

    const modifiedTask = updated.find((t) => t.id === deferRec.taskId);
    expect(modifiedTask.dueDate).toBe('2026-12-12');
    expect(modifiedTask.priority).toBe('medium');
    expect(modifiedTask.lastModifiedBy).toBe('user_modified_ai');
  });

  it('builds a daily and model-tailored summary report with autonomy stats', () => {
    const tasks = makeSampleTasks(today);
    const now = new Date(2026, 11, 9, 15, 0, 0);
    const report = generateSummaryReport(
      tasks,
      USER_TYPES.ADAPTIVE_EXPLORER,
      [
        { action: 'accepted' },
        { action: 'modified' },
        { action: 'rejected' },
      ],
      now
    );

    expect(report.today).toBe(getTodayIso(now));
    expect(report.daily.completedTodayCount).toBe(1);
    expect(report.daily.focusMinutesToday).toBe(20);
    expect(report.adaptive.driftingPending.length).toBe(1);
    expect(report.autonomy.accepted).toBe(1);
    expect(report.autonomy.modified).toBe(1);
    expect(report.autonomy.rejected).toBe(1);
    expect(report.autonomy.userDirectedShare).toBe(67);
  });
});
