# User Modeling Documentation

## 1. Overview
This document defines the two distinct user types supported by **AutonoTask** and explains how each user model meaningfully changes the application's behavior, interface controls, intelligent recommendations, and reporting—going well beyond superficial changes like names, avatars, or color themes.

---

## 2. User Type Profiles

### User Type 1: Structured Planner (*Persona: Alex — Deadline-Driven Organizer*)

* **Goals and Motivations**
  * Meet academic and project deadlines reliably without last-minute cramming.
  * Maintain predictable daily structure, clear priority tiers, and measurable productivity streaks.
  * Track analytical progress over the week (on-time delivery and daily focus capacity).

* **Task Management Habits**
  * Assigns explicit due dates, due times, priority levels (`High`, `Medium`, `Low`), Eisenhower flags (`Urgent` / `Important`), and realistic minute estimates.
  * Plans each day against a daily time budget (default: `360 minutes`).
  * Prefers reviewing unfinished deadlines and weekly patterns to catch bottlenecks early.

* **Preferences and Interaction Patterns**
  * Prefers a **ranked schedule & priority queue** rather than an unsorted list.
  * Expects visual workload warnings when too many minutes are scheduled for today.
  * Likes structured, advance reminders (`Proactive` cadence) and quantitative KPI metrics.

* **Needs and Potential Difficulties**
  * Tends to **overcommit** multiple high-effort tasks onto the same day, causing schedule overload and stress.
  * Needs quick clarity on which task deserves immediate focus when several deadlines cluster within 24–48 hours.

* **Preferred Type of Assistance and Recommendations**
  * Ranking and elevating urgent due-today tasks that were under-prioritized.
  * Suggesting **capacity-protecting deferrals** (moving lower-urgency items to tomorrow when today's planned minutes exceed the daily limit).
  * Pre-scheduling advance reminders for large upcoming tasks.

---

### User Type 2: Adaptive Explorer (*Persona: Sam — Flexible Flow-Based Doer*)

* **Goals and Motivations**
  * Maintain steady, low-stress momentum without feeling boxed into rigid hour-by-hour calendars.
  * Make productive use of variable pockets of free time by matching tasks to current mental energy.
  * Celebrate small wins while avoiding guilt-inducing overdue alarms.

* **Task Management Habits**
  * Tags tasks by effort duration (`15m`, `30m`, `60m+`), energy demand (`Low`, `Medium`, `High`), and best time of day (`Morning`, `Afternoon`, `Evening`).
  * Works opportunistically between classes, errands, or meetings whenever time opens up.
  * Occasionally lets unscheduled or recurring chores sit unfinished for multiple days.

* **Preferences and Interaction Patterns**
  * Prefers an interactive **"Right Now Flow Matcher"** where selecting available minutes (`15m`, `30m`, `60m`, `90m+`) and current energy immediately surfaces best-fit tasks.
  * Prefers calm, low-frequency nudges (`Minimal` cadence) over strict deadline countdowns.
  * Responds positively to momentum highlights and gentle starter suggestions.

* **Needs and Potential Difficulties**
  * Experiences **decision paralysis** when confronted with a long backlog of tasks with no clear starting point.
  * Easily overlooks **recurring or low-urgency tasks** that have drifted unfinished for 3+ days.

* **Preferred Type of Assistance and Recommendations**
  * Context-aware activity recommendations tailored to currently available time, energy, and time of day.
  * Breaking down or lowering the friction of drifting/recurring tasks (e.g., suggesting a 15-minute low-energy starter step).
  * Highlighting quick-win tasks to build momentum during low-energy periods.

---

## 3. How User Models Influence System Behavior

| System Behavior | Structured Planner (`structured_planner`) | Adaptive Explorer (`adaptive_explorer`) |
|---|---|---|
| **Default Task Sorting** (`sortTasksForUserModel`) | Sorts pending tasks by `Due Date` → `Eisenhower Urgency/Importance` → `Priority` → `Due Time`. | Dynamically scores and reorders tasks via `computeFlowFit` using current `availableMinutes`, `currentEnergy`, and `timeOfDay`. |
| **Workspace Header Control** | **Daily Workload Capacity Monitor** (`plannedMinutes / dailyCapacityMinutes` progress bar + overload alert). | **Right Now Flow Matcher** (interactive chips for Available Time, Current Energy, and Time of Day). |
| **Task Card Metadata** | Emphasizes Priority badges, Due Date/Time, `Urgent & Important` tags, and Reminder indicators. | Emphasizes Energy level, Best Time of Day, live Flow Fit reasons (e.g., `Fits 30m window`), and Drift/Recurring indicators. |
| **AI Recommendation Rules** (`generateRecommendations`) | 1. Elevate priority of urgent due-today tasks.<br>2. Suggest deferring lowest-urgency task when daily capacity is exceeded.<br>3. Schedule advance reminders for tomorrow's heavy tasks. | 1. Recommend best-fit task for current time window & energy.<br>2. Suggest 15m low-friction step for drifting/recurring tasks (`daysPending >= 3`).<br>3. Recommend quick-win momentum task. |
| **Summary Report Insights** | Shows 7-day completion bar chart, weekly focus minutes, peak productivity window, and upcoming unfinished deadlines. | Shows quick wins completed, drifting/recurring unfinished tasks, and open category attention areas. |

---

## 4. Justification for Selected Optional Features

From the assignment's optional feature list, we intentionally selected and mapped features to address the distinct needs of each user type:

1. **Optional Feature #1 — Weekly Summaries, Productivity Patterns & Unfinished Highlights** (*Mapped primarily to Structured Planner*):
   * **Why selected**: Structured Planners are motivated by measurable streaks and early bottleneck detection. The 7-day completion chart, peak window detection, and unfinished deadline list directly support their planning cycle.
2. **Optional Feature #2 & #5 — Priority Suggestions & Urgency/Importance Organization** (*Mapped to Structured Planner*):
   * **Why selected**: Directly resolves deadline clustering and schedule overload by classifying tasks with Eisenhower flags (`Urgent` / `Important`), ordering by due date and priority, and proposing capacity-saving deferrals.
3. **Optional Feature #3 — Recommend Suitable Activities Based on Available Time & Time of Day** (*Mapped to Adaptive Explorer*):
   * **Why selected**: Directly solves decision paralysis for Adaptive Explorers by matching tasks to whatever pocket of time (`15m–90m+`), energy level, and time of day (`morning`, `afternoon`, `evening`) they currently have.
4. **Optional Feature #4 — Personalized Reminders Based on Preferred Schedule & Frequency** (*Adapted across both models*):
   * **Why selected**: Structured Planners default to `Proactive` advance prep reminders at a preferred morning time (`08:30`), whereas Adaptive Explorers default to `Minimal` low-frequency gentle nudges (`14:00`), preventing notification fatigue.
5. **Optional Feature #6 — Identify Completed Goals, Recurring Unfinished Tasks & Attention Areas** (*Mapped primarily to Adaptive Explorer*):
   * **Why selected**: Adaptive Explorers risk letting recurring chores or unscheduled tasks drift silently. Highlighting tasks open for 3+ days and proposing a low-friction starter step keeps them on track without rigid pressure.
