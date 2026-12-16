import React from 'react';
import {
  CalendarClock,
  Compass,
  ShieldCheck,
  Sparkles,
  ArrowRight,
  CheckCircle2,
  SlidersHorizontal,
  XCircle,
  BarChart3,
  Clock,
  Zap,
  Layers,
  Database,
  ArrowDown,
} from 'lucide-react';
import { USER_TYPES } from '../models/userModels.js';

export default function InfographicLandingView({
  tasks,
  autonomyLog,
  backendStatus,
  activeUserType,
  onEnterWorkspace,
  onOpenReport,
}) {
  const pendingCount = tasks.filter((t) => t.status === 'pending').length;
  const completedCount = tasks.filter((t) => t.status === 'completed').length;
  const userDirectedCount = autonomyLog.filter(
    (e) => e.action === 'modified' || e.action === 'rejected' || e.action === 'manual'
  ).length;

  return (
    <div className="infographic-page">
      {/* HERO INFOGRAPHIC BANNER */}
      <section className="info-hero">
        <div className="info-hero-grid">
          <div>
            <div className="info-pill-row">
              <span className="info-pill">
                <Sparkles size={13} /> Performance Innovative Task
              </span>
              <span className="info-pill info-pill-alt">
                <ShieldCheck size={13} /> Mixed-Initiative Autonomy
              </span>
              <span className="info-pill info-pill-live">
                <Database size={13} />{' '}
                {backendStatus.connected
                  ? `Live API (${backendStatus.storageMode})`
                  : 'Local Cache Mode'}
              </span>
            </div>

            <h2 className="info-hero-title">
              One Smart To-Do System.
              <br />
              <span>Two Distinct User Minds.</span>
            </h2>
            <p className="info-hero-desc">
              <strong>AutonoTask</strong> demonstrates how intelligent task assistance adapts its
              interface, prioritization rules, and progress reports to different user behaviors—while
              guaranteeing the human always holds final authority over every decision.
            </p>

            <div className="info-hero-actions">
              <button
                type="button"
                className="btn-hero-primary"
                onClick={() => onEnterWorkspace(USER_TYPES.STRUCTURED_PLANNER)}
              >
                <CalendarClock size={18} />
                Launch as Structured Planner
                <ArrowRight size={16} />
              </button>
              <button
                type="button"
                className="btn-hero-secondary"
                onClick={() => onEnterWorkspace(USER_TYPES.ADAPTIVE_EXPLORER)}
              >
                <Compass size={18} />
                Launch as Adaptive Explorer
                <ArrowRight size={16} />
              </button>
            </div>
          </div>

          {/* LIVE SYSTEM TELEMETRY INFOGRAPHIC CARD */}
          <div className="info-stat-panel">
            <div className="info-stat-header">
              <span>Live Prototype Snapshot</span>
              <button
                type="button"
                className="info-link-btn"
                onClick={onOpenReport}
              >
                Full Report <ArrowRight size={13} />
              </button>
            </div>
            <div className="info-mini-stats">
              <div className="info-mini-stat">
                <div className="info-mini-num">{tasks.length}</div>
                <div className="info-mini-label">Total Tasks</div>
              </div>
              <div className="info-mini-stat">
                <div className="info-mini-num" style={{ color: '#38bdf8' }}>{pendingCount}</div>
                <div className="info-mini-label">Pending Queue</div>
              </div>
              <div className="info-mini-stat">
                <div className="info-mini-num" style={{ color: '#4ade80' }}>{completedCount}</div>
                <div className="info-mini-label">Completed</div>
              </div>
              <div className="info-mini-stat">
                <div className="info-mini-num" style={{ color: '#c084fc' }}>{userDirectedCount}</div>
                <div className="info-mini-label">User-Directed Events</div>
              </div>
            </div>

            <div className="info-active-chip">
              Currently active profile:{' '}
              <strong>
                {activeUserType === USER_TYPES.STRUCTURED_PLANNER
                  ? 'Structured Planner (Alex)'
                  : 'Adaptive Explorer (Sam)'}
              </strong>
            </div>
          </div>
        </div>
      </section>

      {/* SECTION 1: TWO USER MODELS INFOGRAPHIC COMPARISON */}
      <section className="info-section">
        <div className="info-section-head">
          <span className="info-kicker">01 / USER MODELING ENGINE</span>
          <h3>How Behavior Changes Beyond Cosmetics</h3>
          <p>
            Switching models dynamically rewires task sorting, workspace controls, AI rules, and analytics.
          </p>
        </div>

        <div className="info-model-grid">
          {/* MODEL A */}
          <div className="info-model-card info-model-planner">
            <div className="info-model-top">
              <div className="info-model-badge planner">
                <CalendarClock size={18} /> User Type A
              </div>
              <span className="info-persona-tag">Alex • Deadline-Driven</span>
            </div>
            <h4>Structured Planner</h4>
            <p className="info-model-summary">
              Needs hard deadlines, Eisenhower urgency/importance clarity, and protection against daily overcommitment.
            </p>

            <div className="info-flow-steps">
              <div className="info-flow-step">
                <span className="step-num">1</span>
                <div>
                  <strong>Sorting Rule</strong>
                  <span>Due Date → Urgent/Important → Priority → Due Time</span>
                </div>
              </div>
              <div className="info-flow-step">
                <span className="step-num">2</span>
                <div>
                  <strong>Workspace Control</strong>
                  <span>Daily Workload Capacity Bar (alerts if &gt; 360 mins/day)</span>
                </div>
              </div>
              <div className="info-flow-step">
                <span className="step-num">3</span>
                <div>
                  <strong>AI Suggestions</strong>
                  <span>Elevate urgent tasks, defer overload, set advance prep alerts</span>
                </div>
              </div>
              <div className="info-flow-step">
                <span className="step-num">4</span>
                <div>
                  <strong>Selected Features</strong>
                  <span>#1 Weekly 7-Day Chart, #2/#5 Priority Matrix, #4 Proactive Reminders</span>
                </div>
              </div>
            </div>

            <button
              type="button"
              className="btn btn-primary"
              style={{ width: '100%', justifyContent: 'center', marginTop: 14, background: '#2563eb', borderColor: '#2563eb' }}
              onClick={() => onEnterWorkspace(USER_TYPES.STRUCTURED_PLANNER)}
            >
              Open Structured Planner Mode <ArrowRight size={15} />
            </button>
          </div>

          {/* CENTER VS DIVIDER */}
          <div className="info-vs-bridge" aria-hidden="true">
            <div className="info-vs-circle">VS</div>
            <div className="info-vs-line" />
            <span className="info-vs-label">Same Task Data, Adaptive Behavior</span>
          </div>

          {/* MODEL B */}
          <div className="info-model-card info-model-explorer">
            <div className="info-model-top">
              <div className="info-model-badge explorer">
                <Compass size={18} /> User Type B
              </div>
              <span className="info-persona-tag">Sam • Flow &amp; Energy Driven</span>
            </div>
            <h4>Adaptive Explorer</h4>
            <p className="info-model-summary">
              Works opportunistically in free time pockets, struggles with decision paralysis, and avoids rigid alarms.
            </p>

            <div className="info-flow-steps">
              <div className="info-flow-step">
                <span className="step-num explorer">1</span>
                <div>
                  <strong>Sorting Rule</strong>
                  <span>Real-time Flow Fit score (Available Time + Energy + Time of Day)</span>
                </div>
              </div>
              <div className="info-flow-step">
                <span className="step-num explorer">2</span>
                <div>
                  <strong>Workspace Control</strong>
                  <span>Interactive &ldquo;Right Now Flow Matcher&rdquo; (15m–90m+, Low/Med/High)</span>
                </div>
              </div>
              <div className="info-flow-step">
                <span className="step-num explorer">3</span>
                <div>
                  <strong>AI Suggestions</strong>
                  <span>Best-fit task now, 15m starter breakdown for 3+ day drifting tasks</span>
                </div>
              </div>
              <div className="info-flow-step">
                <span className="step-num explorer">4</span>
                <div>
                  <strong>Selected Features</strong>
                  <span>#3 Time/Energy Match, #4 Minimal Cadence, #6 Recurring Drift Alerts</span>
                </div>
              </div>
            </div>

            <button
              type="button"
              className="btn btn-primary"
              style={{ width: '100%', justifyContent: 'center', marginTop: 14, background: '#0d9488', borderColor: '#0d9488' }}
              onClick={() => onEnterWorkspace(USER_TYPES.ADAPTIVE_EXPLORER)}
            >
              Open Adaptive Explorer Mode <ArrowRight size={15} />
            </button>
          </div>
        </div>
      </section>

      {/* SECTION 2: MIXED-INITIATIVE AUTONOMY PIPELINE DIAGRAM */}
      <section className="info-section">
        <div className="info-section-head">
          <span className="info-kicker">02 / USER AUTONOMY ARCHITECTURE</span>
          <h3>How Mixed-Initiative Decisions Work</h3>
          <p>
            Intelligent recommendations advise with transparent reasoning—they never mutate your tasks automatically.
          </p>
        </div>

        <div className="info-pipeline">
          <div className="pipe-node">
            <div className="pipe-icon" style={{ background: '#eff6ff', color: '#2563eb' }}>
              <Layers size={20} />
            </div>
            <div className="pipe-step">STEP 1</div>
            <h5>User Task Store</h5>
            <p>Full manual CRUD &amp; status tracking via REST API + local cache.</p>
          </div>

          <div className="pipe-arrow"><ArrowRight size={20} /></div>

          <div className="pipe-node">
            <div className="pipe-icon" style={{ background: '#f5f3ff', color: '#7c3aed' }}>
              <Zap size={20} />
            </div>
            <div className="pipe-step">STEP 2</div>
            <h5>Model-Aware Rules</h5>
            <p>Evaluates deadlines/capacity or time-window/energy &amp; drift age.</p>
          </div>

          <div className="pipe-arrow"><ArrowRight size={20} /></div>

          <div className="pipe-node">
            <div className="pipe-icon" style={{ background: '#fffbeb', color: '#d97706' }}>
              <Sparkles size={20} />
            </div>
            <div className="pipe-step">STEP 3</div>
            <h5>Advisory Proposal</h5>
            <p>Shown with explicit rule reasoning—zero auto-applied edits.</p>
          </div>

          <div className="pipe-arrow"><ArrowRight size={20} /></div>

          <div className="pipe-node pipe-node-autonomy">
            <div className="pipe-icon" style={{ background: '#f0fdf4', color: '#16a34a' }}>
              <ShieldCheck size={20} />
            </div>
            <div className="pipe-step">STEP 4 — USER DECIDES</div>
            <h5>3-Way Human Control</h5>
            <div className="pipe-decision-pills">
              <span className="badge badge-success"><CheckCircle2 size={11} /> Accept</span>
              <span className="badge badge-accent"><SlidersHorizontal size={11} /> Modify</span>
              <span className="badge badge-high"><XCircle size={11} /> Reject</span>
            </div>
          </div>
        </div>

        <div className="info-mobile-arrow" aria-hidden="true">
          <ArrowDown size={18} /> All decisions are recorded in the Autonomy Audit Log &amp; Summary Report
        </div>
      </section>

      {/* SECTION 3: CORE & OPTIONAL CAPABILITY MATRIX */}
      <section className="info-section">
        <div className="info-feature-strip">
          <div className="info-strip-item">
            <CheckCircle2 size={20} color="#16a34a" />
            <div>
              <strong>Essential CRUD &amp; Tracking</strong>
              <span>Add, edit, delete, complete &amp; filter pending/done tasks</span>
            </div>
          </div>
          <div className="info-strip-item">
            <BarChart3 size={20} color="#2563eb" />
            <div>
              <strong>Daily &amp; Weekly Reports</strong>
              <span>Daily focus minutes, 7-day chart &amp; Markdown export</span>
            </div>
          </div>
          <div className="info-strip-item">
            <Clock size={20} color="#0d9488" />
            <div>
              <strong>AI Mode Safeguards</strong>
              <span>Switch anytime between Active, On-Demand, or Paused</span>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
