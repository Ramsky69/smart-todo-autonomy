import React from 'react';
import { BarChart3, CheckCircle2, Clock, Copy, ShieldCheck, AlertTriangle } from 'lucide-react';
import { USER_MODELS, USER_TYPES } from '../models/userModels.js';

export default function SummaryReportView({ report, onCopyMarkdown }) {
  const model = USER_MODELS[report.userType];
  const isPlanner = report.userType === USER_TYPES.STRUCTURED_PLANNER;
  const maxDayCount = Math.max(1, ...report.weekly.days.map((d) => d.completedCount));

  return (
    <div>
      <div className="card" style={{ marginBottom: 16 }}>
        <div className="section-header" style={{ marginBottom: 6 }}>
          <div>
            <h2 className="section-title">
              <BarChart3 size={20} color={model.accentColor} />
              Accomplishment & Autonomy Summary Report
            </h2>
            <p style={{ margin: '4px 0 0', fontSize: '0.85rem', color: 'var(--text-muted)' }}>
              Daily Overview ({report.today}) + {model.name} Insights
            </p>
          </div>
          <button type="button" className="btn btn-primary btn-sm" onClick={onCopyMarkdown}>
            <Copy size={14} /> Copy Report (Markdown)
          </button>
        </div>
      </div>

      {/* Daily Overview KPIs (Required for all users) */}
      <div className="kpi-grid">
        <div className="kpi-card">
          <div className="kpi-label">Completed Today</div>
          <div className="kpi-value">{report.daily.completedTodayCount}</div>
          <div className="kpi-sub">{report.daily.focusMinutesToday} focus minutes logged today</div>
        </div>
        <div className="kpi-card">
          <div className="kpi-label">Overall Completion Rate</div>
          <div className="kpi-value">{report.daily.completionRate}%</div>
          <div className="kpi-sub">
            {report.daily.completedTotalCount} completed / {report.daily.totalCount} total tasks
          </div>
        </div>
        <div className="kpi-card">
          <div className="kpi-label">Pending Tasks</div>
          <div className="kpi-value">{report.daily.pendingCount}</div>
          <div className="kpi-sub">
            {isPlanner
              ? `${report.weekly.dueTodayPendingCount} due today • ${report.weekly.overdueCount} overdue`
              : `${report.adaptive.driftingPending.length} drifting/recurring needing attention`}
          </div>
        </div>
        <div className="kpi-card">
          <div className="kpi-label">User-Directed Decisions</div>
          <div className="kpi-value">{report.autonomy.userDirectedShare}%</div>
          <div className="kpi-sub">
            {report.autonomy.modified} modified, {report.autonomy.rejected} rejected, {report.autonomy.accepted} accepted
          </div>
        </div>
      </div>

      <div className="workspace-grid">
        <div>
          {/* Daily Completed Tasks Overview */}
          <div className="card">
            <h3 className="section-title" style={{ marginBottom: 12 }}>
              <CheckCircle2 size={18} color="var(--success)" /> Today&apos;s Accomplishments ({report.today})
            </h3>
            {report.daily.completedTodayTasks.length === 0 ? (
              <p style={{ fontSize: '0.88rem', color: 'var(--text-muted)', margin: 0 }}>
                No tasks marked completed today yet. Complete a task in the Workspace tab to see it logged here.
              </p>
            ) : (
              <ul style={{ margin: 0, paddingLeft: 18 }}>
                {report.daily.completedTodayTasks.map((t) => (
                  <li key={t.id} style={{ marginBottom: 8, fontSize: '0.9rem' }}>
                    <strong>{t.title}</strong>{' '}
                    <span className="badge">{t.category}</span>{' '}
                    <span className="badge">{t.estimatedMinutes}m</span>
                  </li>
                ))}
              </ul>
            )}
          </div>

          {/* Model-Specific Deep Insights */}
          {isPlanner ? (
            <div className="card">
              <h3 className="section-title" style={{ marginBottom: 6 }}>
                <Clock size={18} color={model.accentColor} /> 7-Day Productivity Pattern & Weekly Summary
              </h3>
              <p style={{ margin: '0 0 10px', fontSize: '0.84rem', color: 'var(--text-muted)' }}>
                Weekly total: <strong>{report.weekly.weeklyCompletedCount} tasks</strong> ({report.weekly.weeklyMinutes} mins) • Peak window: <strong>{report.weekly.peakWindow}</strong>
              </p>
              <div className="bar-chart">
                {report.weekly.days.map((day) => {
                  const pct = Math.max(8, Math.round((day.completedCount / maxDayCount) * 100));
                  return (
                    <div key={day.date} className="bar-col">
                      <span style={{ fontSize: '0.75rem', fontWeight: 700 }}>{day.completedCount}</span>
                      <div
                        className="bar-fill"
                        style={{
                          height: `${day.completedCount === 0 ? 8 : pct}%`,
                          opacity: day.completedCount === 0 ? 0.25 : 1,
                        }}
                        title={`${day.date}: ${day.completedCount} tasks (${day.minutes}m)`}
                      />
                      <span style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>{day.label}</span>
                    </div>
                  );
                })}
              </div>

              <div style={{ marginTop: 14, paddingTop: 12, borderTop: '1px solid var(--border)' }}>
                <strong style={{ fontSize: '0.86rem' }}>Upcoming Unfinished Deadlines</strong>
                <ul style={{ margin: '6px 0 0', paddingLeft: 18, fontSize: '0.85rem' }}>
                  {report.weekly.unfinishedDeadlines.map((t) => (
                    <li key={t.id} style={{ marginBottom: 4 }}>
                      {t.title} — Due <strong>{t.dueDate}</strong> ({t.priority.toUpperCase()})
                    </li>
                  ))}
                </ul>
              </div>
            </div>
          ) : (
            <div className="card">
              <h3 className="section-title" style={{ marginBottom: 8 }}>
                <AlertTriangle size={18} color="var(--warning)" /> Momentum & Unfinished Attention Areas
              </h3>
              <p style={{ margin: '0 0 12px', fontSize: '0.86rem', color: 'var(--text-muted)' }}>
                Quick wins completed (≤30m): <strong>{report.adaptive.quickWinsCompleted}</strong> • Areas with open backlog:{' '}
                <strong>{report.adaptive.attentionAreas.join(', ') || 'All balanced!'}</strong>
              </p>
              <div>
                <strong style={{ fontSize: '0.86rem' }}>Recurring or Drifting Unfinished Tasks (3+ days open)</strong>
                {report.adaptive.driftingPending.length === 0 ? (
                  <p style={{ fontSize: '0.85rem', color: 'var(--text-muted)', marginTop: 6 }}>
                    Nothing is drifting right now!
                  </p>
                ) : (
                  <ul style={{ margin: '6px 0 0', paddingLeft: 18, fontSize: '0.85rem' }}>
                    {report.adaptive.driftingPending.map((t) => (
                      <li key={t.id} style={{ marginBottom: 6 }}>
                        <strong>{t.title}</strong> ({t.estimatedMinutes}m, {t.energyRequired} energy) — open {t.daysPending} days
                        {t.recurring && <span className="badge badge-warning" style={{ marginLeft: 6 }}>Recurring</span>}
                      </li>
                    ))}
                  </ul>
                )}
              </div>
            </div>
          )}
        </div>

        <div>
          {/* Category Breakdown */}
          <div className="card">
            <h3 className="section-title" style={{ marginBottom: 10 }}>Progress by Category</h3>
            {report.categories.map((cat) => (
              <div key={cat.category} style={{ marginBottom: 10 }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.85rem', fontWeight: 600 }}>
                  <span>{cat.category}</span>
                  <span>{cat.completed} / {cat.total} done</span>
                </div>
                <div className="capacity-track">
                  <div
                    className="capacity-fill"
                    style={{
                      width: `${cat.total > 0 ? Math.round((cat.completed / cat.total) * 100) : 0}%`,
                      background: model.accentColor,
                    }}
                  />
                </div>
              </div>
            ))}
          </div>

          {/* Autonomy Report Card */}
          <div className="card">
            <h3 className="section-title" style={{ marginBottom: 8 }}>
              <ShieldCheck size={18} color="var(--success)" /> User Autonomy Audit Summary
            </h3>
            <p style={{ fontSize: '0.84rem', color: 'var(--text-muted)', marginTop: 0 }}>
              Tracks how often you accepted AI advice as-is versus modifying it, rejecting it, or acting manually.
            </p>
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10, fontSize: '0.86rem' }}>
              <div className="kpi-card" style={{ padding: 10 }}>
                <div className="kpi-label">Accepted</div>
                <div style={{ fontSize: '1.25rem', fontWeight: 800 }}>{report.autonomy.accepted}</div>
              </div>
              <div className="kpi-card" style={{ padding: 10 }}>
                <div className="kpi-label">Modified by User</div>
                <div style={{ fontSize: '1.25rem', fontWeight: 800 }}>{report.autonomy.modified}</div>
              </div>
              <div className="kpi-card" style={{ padding: 10 }}>
                <div className="kpi-label">Rejected</div>
                <div style={{ fontSize: '1.25rem', fontWeight: 800 }}>{report.autonomy.rejected}</div>
              </div>
              <div className="kpi-card" style={{ padding: 10 }}>
                <div className="kpi-label">Manual User Edits</div>
                <div style={{ fontSize: '1.25rem', fontWeight: 800 }}>{report.autonomy.manual}</div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
