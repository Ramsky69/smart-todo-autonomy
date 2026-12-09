import { USER_TYPES } from '../models/userModels.js';

const PRIORITY_WEIGHT = { high: 3, medium: 2, low: 1 };
const ENERGY_WEIGHT = { low: 1, medium: 2, high: 3 };

function formatLocalIsoDate(date) {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

export function getTodayIso(now = new Date()) {
  return formatLocalIsoDate(now);
}

export function addDaysIso(isoDate, days) {
  const [y, m, d] = isoDate.split('-').map(Number);
  const date = new Date(y, m - 1, d + days);
  return formatLocalIsoDate(date);
}

export function getCurrentTimeOfDay(now = new Date()) {
  const hour = now.getHours();
  if (hour < 12) return 'morning';
  if (hour < 18) return 'afternoon';
  return 'evening';
}

export function computeFlowFit(task, context) {
  const available = context?.availableMinutes ?? 30;
  const energy = context?.currentEnergy ?? 'medium';
  const timeOfDay = context?.timeOfDay ?? 'afternoon';

  let score = 0;
  const reasons = [];

  if (task.estimatedMinutes <= available) {
    score += 45;
    reasons.push(`Fits ${available}m window (${task.estimatedMinutes}m)`);
  } else if (task.estimatedMinutes <= available + 15) {
    score += 18;
    reasons.push(`Slightly over ${available}m window`);
  } else {
    score -= 20;
  }

  const userEnergyVal = ENERGY_WEIGHT[energy] ?? 2;
  const taskEnergyVal = ENERGY_WEIGHT[task.energyRequired] ?? 2;
  if (taskEnergyVal <= userEnergyVal) {
    score += taskEnergyVal === userEnergyVal ? 35 : 22;
    reasons.push(`Matches ${energy} energy`);
  } else {
    score -= 15;
  }

  if (task.bestTimeOfDay === timeOfDay) {
    score += 20;
    reasons.push(`Ideal for ${timeOfDay}`);
  }

  if (task.daysPending >= 3 || task.recurring) {
    score += 10;
    reasons.push('Needs gentle attention');
  }

  return { score, reasons };
}

export function sortTasksForUserModel(tasks, userType, context = {}) {
  const today = context.today || getTodayIso();

  return [...tasks].sort((a, b) => {
    if (a.status !== b.status) {
      return a.status === 'pending' ? -1 : 1;
    }

    if (userType === USER_TYPES.STRUCTURED_PLANNER) {
      const aDue = a.dueDate || '9999-12-31';
      const bDue = b.dueDate || '9999-12-31';
      if (aDue !== bDue) return aDue.localeCompare(bDue);

      const aUrgentScore = (a.urgent ? 2 : 0) + (a.important ? 1 : 0);
      const bUrgentScore = (b.urgent ? 2 : 0) + (b.important ? 1 : 0);
      if (aUrgentScore !== bUrgentScore) return bUrgentScore - aUrgentScore;

      const pDiff = (PRIORITY_WEIGHT[b.priority] ?? 0) - (PRIORITY_WEIGHT[a.priority] ?? 0);
      if (pDiff !== 0) return pDiff;

      return (a.dueTime || '23:59').localeCompare(b.dueTime || '23:59');
    }

    // ADAPTIVE_EXPLORER: sort pending by current flow fit score
    if (a.status === 'pending' && b.status === 'pending') {
      const fitA = computeFlowFit(a, context).score;
      const fitB = computeFlowFit(b, context).score;
      if (fitA !== fitB) return fitB - fitA;
      return a.estimatedMinutes - b.estimatedMinutes;
    }

    return (b.completedAt || today).localeCompare(a.completedAt || today);
  });
}

export function computePlannerWorkload(tasks, dailyCapacityMinutes = 360, today = getTodayIso()) {
  const pendingToday = tasks.filter(
    (t) => t.status === 'pending' && t.dueDate && t.dueDate <= today
  );
  const plannedMinutes = pendingToday.reduce((sum, t) => sum + (Number(t.estimatedMinutes) || 0), 0);
  const utilization = dailyCapacityMinutes > 0
    ? Math.round((plannedMinutes / dailyCapacityMinutes) * 100)
    : 0;

  return {
    pendingTodayCount: pendingToday.length,
    plannedMinutes,
    dailyCapacityMinutes,
    utilization,
    isOverloaded: plannedMinutes > dailyCapacityMinutes,
  };
}

export function generateRecommendations({
  tasks,
  userType,
  context = {},
  settings = {},
  handledKeys = [],
}) {
  if (settings.aiMode === 'paused') {
    return [];
  }

  const today = context.today || getTodayIso();
  const handledSet = new Set(handledKeys);
  const pending = tasks.filter((t) => t.status === 'pending');
  const suggestions = [];

  if (pending.length === 0) {
    return [];
  }

  if (userType === USER_TYPES.STRUCTURED_PLANNER) {
    const capacity = settings.dailyCapacityMinutes ?? 360;
    const workload = computePlannerWorkload(tasks, capacity, today);

    // 1. Prioritize urgent/due-today task whose priority isn't high yet OR highlight top deadline
    const dueTodayNotHigh = pending.find(
      (t) => t.dueDate && t.dueDate <= today && t.priority !== 'high'
    );
    if (dueTodayNotHigh) {
      const key = `planner-prio-${dueTodayNotHigh.id}`;
      if (!handledSet.has(key)) {
        suggestions.push({
          id: key,
          key,
          userType,
          type: 'prioritize',
          badge: 'Deadline Priority',
          taskId: dueTodayNotHigh.id,
          taskTitle: dueTodayNotHigh.title,
          headline: `Elevate "${dueTodayNotHigh.title}" to High Priority`,
          reasoning: `Structured Planner Rule: This task is due today (${dueTodayNotHigh.dueDate} at ${dueTodayNotHigh.dueTime || 'end of day'}) but is currently marked "${dueTodayNotHigh.priority}".`,
          proposedPatch: {
            priority: 'high',
            urgent: true,
          },
          modifiableFields: ['priority', 'dueDate', 'dueTime', 'estimatedMinutes'],
        });
      }
    } else {
      const topUrgent = sortTasksForUserModel(pending, USER_TYPES.STRUCTURED_PLANNER, { today })[0];
      if (topUrgent) {
        const key = `planner-focus-${topUrgent.id}`;
        if (!handledSet.has(key)) {
          suggestions.push({
            id: key,
            key,
            userType,
            type: 'schedule_reminder',
            badge: 'Priority Sequence',
            taskId: topUrgent.id,
            taskTitle: topUrgent.title,
            headline: `Lock in "${topUrgent.title}" as Top Focus Block`,
            reasoning: `Structured Planner Rule: Nearest deadline (${topUrgent.dueDate || 'Unscheduled'} ${topUrgent.dueTime || ''}) with ${topUrgent.priority.toUpperCase()} priority (${topUrgent.estimatedMinutes}m).`,
            proposedPatch: {
              reminderSet: true,
              dueTime: topUrgent.dueTime || settings.preferredReminderTime || '09:00',
            },
            modifiableFields: ['priority', 'dueDate', 'dueTime', 'estimatedMinutes'],
          });
        }
      }
    }

    // 2. Workload overload deferral suggestion
    const dueTodayOrEarlier = pending.filter((t) => t.dueDate && t.dueDate <= today);
    if (workload.isOverloaded && dueTodayOrEarlier.length > 1) {
      const deferCandidate = [...dueTodayOrEarlier].sort((a, b) => {
        const pDiff = (PRIORITY_WEIGHT[a.priority] ?? 2) - (PRIORITY_WEIGHT[b.priority] ?? 2);
        if (pDiff !== 0) return pDiff;
        return (a.important ? 1 : 0) - (b.important ? 1 : 0);
      })[0];

      if (deferCandidate) {
        const nextDay = addDaysIso(today, 1);
        const key = `planner-defer-${deferCandidate.id}-${today}`;
        if (!handledSet.has(key)) {
          suggestions.push({
            id: key,
            key,
            userType,
            type: 'defer',
            badge: 'Capacity Protection',
            taskId: deferCandidate.id,
            taskTitle: deferCandidate.title,
            headline: `Reschedule "${deferCandidate.title}" to ${nextDay}`,
            reasoning: `Structured Planner Rule: Today's planned workload is ${workload.plannedMinutes}m, exceeding your ${capacity}m daily capacity. Deferring a lower-urgency item protects your high-priority deadlines.`,
            proposedPatch: {
              dueDate: nextDay,
            },
            modifiableFields: ['dueDate', 'dueTime', 'priority', 'estimatedMinutes'],
          });
        }
      }
    }

    // 3. Proactive reminder cadence suggestion for tomorrow's large task
    const tomorrow = addDaysIso(today, 1);
    const heavyUpcoming = pending.find(
      (t) => t.dueDate === tomorrow && t.estimatedMinutes >= 60 && !t.reminderSet
    );
    if (heavyUpcoming && settings.reminderCadence !== 'minimal') {
      const key = `planner-remind-${heavyUpcoming.id}`;
      if (!handledSet.has(key)) {
        suggestions.push({
          id: key,
          key,
          userType,
          type: 'schedule_reminder',
          badge: 'Advance Reminder',
          taskId: heavyUpcoming.id,
          taskTitle: heavyUpcoming.title,
          headline: `Schedule morning prep reminder for "${heavyUpcoming.title}"`,
          reasoning: `Structured Planner Rule: ${heavyUpcoming.estimatedMinutes}m task is due tomorrow (${tomorrow}). Your "${settings.reminderCadence}" reminder cadence recommends pre-scheduling a reminder.`,
          proposedPatch: {
            reminderSet: true,
            dueTime: heavyUpcoming.dueTime || '09:00',
          },
          modifiableFields: ['dueDate', 'dueTime', 'estimatedMinutes'],
        });
      }
    }
  } else {
    // ADAPTIVE_EXPLORER
    const available = context.availableMinutes ?? 30;
    const energy = context.currentEnergy ?? 'medium';
    const timeOfDay = context.timeOfDay ?? getCurrentTimeOfDay();

    // 1. Best-fit task for current time window + energy + time of day
    const rankedByFit = pending
      .map((t) => ({ task: t, fit: computeFlowFit(t, { availableMinutes: available, currentEnergy: energy, timeOfDay }) }))
      .sort((a, b) => b.fit.score - a.fit.score);

    const bestFit = rankedByFit[0];
    if (bestFit) {
      const key = `explorer-fit-${bestFit.task.id}-${available}-${energy}-${timeOfDay}`;
      if (!handledSet.has(key)) {
        const needsSlice = bestFit.task.estimatedMinutes > available;
        suggestions.push({
          id: key,
          key,
          userType,
          type: 'flow_match',
          badge: 'Time & Energy Match',
          taskId: bestFit.task.id,
          taskTitle: bestFit.task.title,
          headline: needsSlice
            ? `Try a ${available}m starter block on "${bestFit.task.title}"`
            : `Recommended Now: "${bestFit.task.title}" (${bestFit.task.estimatedMinutes}m)`,
          reasoning: `Adaptive Explorer Rule: Based on your ${available}m window, ${energy} energy, and ${timeOfDay} timing (${bestFit.fit.reasons.join(', ') || 'best available match'}).`,
          proposedPatch: needsSlice
            ? { estimatedMinutes: available, energyRequired: energy }
            : { bestTimeOfDay: timeOfDay, energyRequired: energy },
          modifiableFields: ['estimatedMinutes', 'energyRequired', 'bestTimeOfDay', 'title'],
        });
      }
    }

    // 2. Drifting or recurring unfinished task check-in
    const drifting = pending.find((t) => t.daysPending >= 3 || t.recurring);
    if (drifting) {
      const key = `explorer-drift-${drifting.id}`;
      if (!handledSet.has(key)) {
        const reducedMinutes = Math.min(drifting.estimatedMinutes, 15);
        suggestions.push({
          id: key,
          key,
          userType,
          type: 'drift_nudge',
          badge: drifting.recurring ? 'Recurring Check-In' : 'Unfinished Drift',
          taskId: drifting.id,
          taskTitle: drifting.title,
          headline: `Simplify "${drifting.title}" into a ${reducedMinutes}m low-friction step`,
          reasoning: `Adaptive Explorer Rule: This ${drifting.recurring ? 'recurring ' : ''}task has stayed open for ${drifting.daysPending} days. Lowering the activation bar helps overcome procrastination without pressure.`,
          proposedPatch: {
            estimatedMinutes: reducedMinutes,
            energyRequired: 'low',
          },
          modifiableFields: ['estimatedMinutes', 'energyRequired', 'title', 'bestTimeOfDay'],
        });
      }
    }

    // 3. Quick-win momentum item if different from bestFit
    const quickWin = pending.find(
      (t) => t.id !== bestFit?.task?.id && t.estimatedMinutes <= 20 && t.energyRequired === 'low'
    );
    if (quickWin) {
      const key = `explorer-quick-${quickWin.id}`;
      if (!handledSet.has(key)) {
        suggestions.push({
          id: key,
          key,
          userType,
          type: 'quick_win',
          badge: 'Quick-Win Momentum',
          taskId: quickWin.id,
          taskTitle: quickWin.title,
          headline: `Build momentum with "${quickWin.title}" (${quickWin.estimatedMinutes}m)`,
          reasoning: `Adaptive Explorer Rule: Low-energy quick win (${quickWin.estimatedMinutes}m) that fits smoothly between activities.`,
          proposedPatch: {
            bestTimeOfDay: timeOfDay,
            energyRequired: 'low',
          },
          modifiableFields: ['estimatedMinutes', 'energyRequired', 'bestTimeOfDay'],
        });
      }
    }
  }

  return suggestions;
}

export function applyRecommendationToTasks(tasks, recommendation, customPatch = null) {
  const patch = customPatch ? { ...recommendation.proposedPatch, ...customPatch } : recommendation.proposedPatch;
  return tasks.map((task) => {
    if (task.id !== recommendation.taskId) return task;
    return {
      ...task,
      ...patch,
      lastModifiedBy: customPatch ? 'user_modified_ai' : 'ai_accepted',
    };
  });
}

export function generateSummaryReport(tasks, userType, autonomyLog = [], now = new Date()) {
  const today = getTodayIso(now);
  const completedTasks = tasks.filter((t) => t.status === 'completed');
  const pendingTasks = tasks.filter((t) => t.status === 'pending');

  const completedToday = completedTasks.filter(
    (t) => (t.completedAt || '').slice(0, 10) === today
  );
  const focusMinutesToday = completedToday.reduce(
    (sum, t) => sum + (Number(t.estimatedMinutes) || 0),
    0
  );

  const totalCount = tasks.length;
  const completionRate = totalCount > 0 ? Math.round((completedTasks.length / totalCount) * 100) : 0;

  // Category breakdown across all tasks
  const categoryMap = {};
  for (const t of tasks) {
    if (!categoryMap[t.category]) {
      categoryMap[t.category] = { category: t.category, total: 0, completed: 0, pending: 0 };
    }
    categoryMap[t.category].total += 1;
    if (t.status === 'completed') categoryMap[t.category].completed += 1;
    else categoryMap[t.category].pending += 1;
  }

  // 7-day weekly overview (Structured Planner + overall record)
  const weeklyDays = [];
  for (let offset = -6; offset <= 0; offset += 1) {
    const dayIso = addDaysIso(today, offset);
    const dayCompleted = completedTasks.filter((t) => (t.completedAt || '').slice(0, 10) === dayIso);
    const minutes = dayCompleted.reduce((sum, t) => sum + (Number(t.estimatedMinutes) || 0), 0);
    const label = new Date(`${dayIso}T00:00:00`).toLocaleDateString('en-US', { weekday: 'short' });
    weeklyDays.push({
      date: dayIso,
      label,
      completedCount: dayCompleted.length,
      minutes,
    });
  }

  const overduePending = pendingTasks.filter((t) => t.dueDate && t.dueDate < today);
  const dueTodayPending = pendingTasks.filter((t) => t.dueDate === today);

  // Peak productivity time of day from completed tasks
  const timeBuckets = { morning: 0, afternoon: 0, evening: 0 };
  for (const t of completedTasks) {
    if (t.completedAt && t.completedAt.includes('T')) {
      const hour = Number(t.completedAt.slice(11, 13));
      if (hour < 12) timeBuckets.morning += 1;
      else if (hour < 18) timeBuckets.afternoon += 1;
      else timeBuckets.evening += 1;
    } else if (t.bestTimeOfDay && timeBuckets[t.bestTimeOfDay] !== undefined) {
      timeBuckets[t.bestTimeOfDay] += 1;
    }
  }
  const peakWindow = Object.entries(timeBuckets).sort((a, b) => b[1] - a[1])[0]?.[0] || 'morning';

  // Adaptive Explorer highlights
  const quickWinsCompleted = completedTasks.filter((t) => (t.estimatedMinutes || 0) <= 30).length;
  const driftingPending = pendingTasks.filter((t) => (t.daysPending || 0) >= 3 || t.recurring);
  const attentionAreas = Object.values(categoryMap)
    .filter((c) => c.pending > c.completed)
    .map((c) => c.category);

  // Autonomy metrics
  const accepted = autonomyLog.filter((e) => e.action === 'accepted').length;
  const modified = autonomyLog.filter((e) => e.action === 'modified').length;
  const rejected = autonomyLog.filter((e) => e.action === 'rejected').length;
  const manual = autonomyLog.filter((e) => e.action === 'manual').length;
  const aiInteractions = accepted + modified + rejected;
  const userDirectedShare = aiInteractions > 0
    ? Math.round(((modified + rejected) / aiInteractions) * 100)
    : 100;

  return {
    generatedAt: now.toISOString(),
    today,
    userType,
    daily: {
      completedTodayCount: completedToday.length,
      completedTodayTasks: completedToday,
      focusMinutesToday,
      pendingCount: pendingTasks.length,
      completedTotalCount: completedTasks.length,
      totalCount,
      completionRate,
    },
    weekly: {
      days: weeklyDays,
      weeklyCompletedCount: weeklyDays.reduce((s, d) => s + d.completedCount, 0),
      weeklyMinutes: weeklyDays.reduce((s, d) => s + d.minutes, 0),
      overdueCount: overduePending.length,
      dueTodayPendingCount: dueTodayPending.length,
      peakWindow,
      unfinishedDeadlines: pendingTasks
        .filter((t) => t.dueDate)
        .sort((a, b) => a.dueDate.localeCompare(b.dueDate))
        .slice(0, 4),
    },
    adaptive: {
      quickWinsCompleted,
      driftingPending,
      attentionAreas,
      completedGoals: completedTasks.slice(0, 5),
    },
    autonomy: {
      accepted,
      modified,
      rejected,
      manual,
      aiInteractions,
      userDirectedShare,
    },
    categories: Object.values(categoryMap),
  };
}
