# Prototype Verification, User Testing Protocol & Autonomy Evidence

## 1. Automated Functional & UI Verification Observations (Completed)

Before conducting live peer/group user testing, the prototype was verified through both unit tests (`vitest`) and end-to-end browser verification in headless Chrome (`1400×920` viewport) with zero console or runtime errors.

### Verified Functional Checklist
| Requirement | Observed Prototype Behavior | Evidence Screenshot |
|---|---|---|
| **CRUD & Completion Tracking** | Added a task (`E2E Verification Temp Task`), marked it completed, edited its title, verified Pending (`6`) & Completed (`4`) counters, and deleted the temporary task. | [Structured Planner Workspace](screenshots/01-structured-planner-workspace.png) |
| **User Model 1 — Structured Planner** | Displays Daily Workload Capacity Monitor (`195 / 360 mins today, 54%`), sorts pending tasks by due date & urgency/importance, and generates `Deadline Priority` & `Advance Reminder` suggestions. | [Structured Planner Workspace](screenshots/01-structured-planner-workspace.png) |
| **User Model 2 — Adaptive Explorer** | Replaces capacity bars with the interactive **Right Now Flow Matcher** (`Available Time`, `Current Energy`, `Time of Day`); selecting `15m` + `low` energy reorders tasks by fit and generates `Time & Energy Match`, `Recurring Check-In`, and `Quick-Win Momentum` suggestions. | [Adaptive Explorer Workspace](screenshots/02-adaptive-explorer-workspace.png) |
| **Accept / Modify / Reject AI Suggestions** | Verified **Modify** (customized priority and applied user version, tagged `User-Modified AI`), **Reject** (dismissed with reason `"Not my priority right now"`, tasks remained unchanged), and **Accept** (applied Adaptive Explorer suggestion). All events were recorded in the **Autonomy & Decision Log**. | [Adaptive Explorer Workspace](screenshots/02-adaptive-explorer-workspace.png) |
| **Summary Report (Daily + Model Insights)** | Verified Daily Overview KPIs (`2` completed today, `40` focus mins, `40%` overall completion, `67%` user-directed decisions), **7-Day Productivity Pattern** chart for Structured Planner, and **Momentum & Drifting Tasks** report for Adaptive Explorer. | [Planner Weekly Summary](screenshots/04-planner-weekly-summary-report.png), [Adaptive Summary](screenshots/03-adaptive-summary-report.png) |
| **User Autonomy & Model Settings** | Verified switching AI Assistance Mode (`Active`, `On-Demand`, `Paused`), Reminder Cadence (`Proactive`, `Balanced`, `Minimal`), and side-by-side model inspection. | [User Models & Autonomy](screenshots/05-user-models-and-autonomy.png) |

---

## 2. Visual Evidence Gallery

### A. Structured Planner Mode (Schedule, Priority & Capacity Monitor)
![Structured Planner Workspace](screenshots/01-structured-planner-workspace.png)

### B. Adaptive Explorer Mode (Time & Energy Flow Matcher + Autonomy Log)
![Adaptive Explorer Workspace](screenshots/02-adaptive-explorer-workspace.png)

### C. Summary Reports (Model-Specific Daily & Weekly Insights)
![Planner Weekly Summary Report](screenshots/04-planner-weekly-summary-report.png)
![Adaptive Explorer Summary Report](screenshots/03-adaptive-summary-report.png)

### D. User Models & Autonomy Configuration
![User Models and Autonomy Tab](screenshots/05-user-models-and-autonomy.png)

---

## 3. Group User Testing Protocol & Observation Sheet (For Live Participants)

> **Instructions for Group Submission**: Have at least one participant test **Structured Planner** and one test **Adaptive Explorer** (or each participant test both). Record real observations below and attach photos of your live testing session alongside the UI screenshots above.

### Participant Observation Log Template
| Criterion | Tester A (Structured Planner) | Tester B (Adaptive Explorer) |
|---|---|---|
| **1. Understanding & Navigation** — Could the user add, edit, complete, delete tasks, and find the Summary Report easily? | *[Record observed actions, hesitations, or feedback]* | *[Record observed actions, hesitations, or feedback]* |
| **2. Relevance of Model-Based Assistance** — Did the workspace layout and sorting match their habits? | *[Record feedback on deadline queue & capacity meter]* | *[Record feedback on 15m/30m/60m+ time & energy matcher]* |
| **3. Usefulness & Appropriateness of Suggestions** — Were AI suggestions helpful and well-reasoned? | *[Record which suggestions helped or felt unnecessary]* | *[Record which suggestions helped or felt unnecessary]* |
| **4. Accept / Reject / Modify Control** — Did the user try modifying or rejecting a suggestion? | *[Record exact modified/rejected example]* | *[Record exact modified/rejected example]* |
| **5. Perceived Autonomy** — Did the user feel in control of their tasks and decisions? | *[Record participant quote/rating]* | *[Record participant quote/rating]* |

### Specific Examples Observed in Prototype Design
* **How the application supports user autonomy**:
  1. AI recommendations sit in a separate **Advisory-Only** column and never alter task priority, due dates, or durations automatically.
  2. Every recommendation provides **Modify** (allowing custom field overrides before applying) and **Reject** (dismissing with an optional reason), plus a system-wide **Paused (100% Manual)** switch.
  3. The **Autonomy & Decision Log** makes user overrides transparent by explicitly tagging tasks as `User-Modified AI` and reporting the percentage of user-directed decisions.
* **Potential autonomy limitations identified during inspection**:
  1. When a suggestion is **Rejected**, it stays dismissed for that exact rule key until sample data is reset; adding a `"Restore dismissed suggestions"` option would give users even finer reversibility.
  2. In Adaptive Explorer mode, auto-reordering tasks as the user clicks `15m` / `Low energy` chips is helpful, though some users might prefer a manual lock/pin toggle so their top task never moves unexpectedly.
