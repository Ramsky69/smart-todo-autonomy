export const USER_TYPES = {
  STRUCTURED_PLANNER: 'structured_planner',
  ADAPTIVE_EXPLORER: 'adaptive_explorer',
};

export const USER_MODELS = {
  [USER_TYPES.STRUCTURED_PLANNER]: {
    id: USER_TYPES.STRUCTURED_PLANNER,
    name: 'Structured Planner',
    personaName: 'Alex (Deadline-Driven Organizer)',
    tagline: 'Deadline-first prioritization, workload capacity tracking & weekly analytical trends.',
    accentColor: '#2563eb',
    softBg: '#eff6ff',
    badgeText: 'Schedule & Priority Mode',
    goalsAndMotivations: [
      'Meet strict academic and project deadlines without last-minute cramming.',
      'Maintain predictable daily structure and measurable completion streaks.',
      'See clear analytical proof of weekly progress and on-time delivery.',
    ],
    taskManagementHabits: [
      'Assigns explicit due dates, urgency/importance tiers, and time estimates.',
      'Plans daily workload against a fixed time budget (e.g., 360 mins/day).',
      'Reviews weekly completion patterns to spot bottlenecks early.',
    ],
    preferencePatterns: [
      'Prefers ranked priority queues and Eisenhower urgency/importance labels.',
      'Values advance deadline warnings and capacity overload alerts.',
      'Interacts best with structured daily/weekly KPI metrics.',
    ],
    needsAndDifficulties: [
      'Overcommits high-priority tasks onto a single day, risking burnout.',
      'Needs clarity when multiple deadlines cluster within 24–48 hours.',
    ],
    preferredAssistance: [
      'Deadline & workload-based task prioritization (Optional Feature #2 & #5)',
      'Scheduled advance reminders with configurable frequency (Optional Feature #4)',
      'Weekly productivity summary & unfinished deadline highlights (Optional Feature #1)',
    ],
    defaultConfig: {
      dailyCapacityMinutes: 360,
      reminderCadence: 'proactive', // minimal | balanced | proactive
      preferredReminderTime: '08:30',
      aiMode: 'active', // active | on_demand | paused
      sortBy: 'deadline_priority',
    },
  },
  [USER_TYPES.ADAPTIVE_EXPLORER]: {
    id: USER_TYPES.ADAPTIVE_EXPLORER,
    name: 'Adaptive Explorer',
    personaName: 'Sam (Flexible Flow-Based Doer)',
    tagline: 'Time-window & energy matching, gentle nudges & drifting-task detection.',
    accentColor: '#0d9488',
    softBg: '#f0fdfa',
    badgeText: 'Flow & Energy Mode',
    goalsAndMotivations: [
      'Build steady, low-stress momentum through realistic small wins.',
      'Match tasks to current available time pockets and mental energy.',
      'Avoid rigid hour-by-hour micromanagement while keeping life organized.',
    ],
    taskManagementHabits: [
      'Tags tasks by effort duration (15m / 30m / 60m+) and energy level (Low / Medium / High).',
      'Works opportunistically when free blocks appear between classes or errands.',
      'Occasionally lets unscheduled or recurring chores drift unfinished for days.',
    ],
    preferencePatterns: [
      'Prefers an interactive "Right Now" matcher (Available Time + Energy + Time of Day).',
      'Dislikes aggressive red countdown alarms; prefers calm, supportive nudges.',
      'Responds well to momentum summaries celebrating completed goals.',
    ],
    needsAndDifficulties: [
      'Experiences decision paralysis when staring at a long unsorted task list.',
      'Forgets recurring or low-urgency tasks that have stayed unfinished for 3+ days.',
    ],
    preferredAssistance: [
      'Context-aware activity matching by available time & time of day (Optional Feature #3)',
      'Gentle low-frequency reminders tailored to calm cadence (Optional Feature #4)',
      'Detection of completed goals & recurring unfinished tasks needing attention (Optional Feature #6)',
    ],
    defaultConfig: {
      dailyCapacityMinutes: 240,
      reminderCadence: 'minimal',
      preferredReminderTime: '14:00',
      aiMode: 'active',
      sortBy: 'flow_match',
    },
  },
};

export const CATEGORIES = ['Academic', 'Project', 'Personal', 'Errands', 'Health'];
export const PRIORITIES = ['high', 'medium', 'low'];
export const ENERGY_LEVELS = ['low', 'medium', 'high'];
export const TIME_OF_DAY_OPTIONS = ['morning', 'afternoon', 'evening'];
