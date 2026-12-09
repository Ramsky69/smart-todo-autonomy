import React from 'react';
import { Sliders, RotateCcw, Users } from 'lucide-react';
import { USER_MODELS, USER_TYPES } from '../models/userModels.js';

export default function UserModelInspectorView({
  activeUserType,
  onSelectUserType,
  settings,
  onUpdateSettings,
  onResetDemo,
}) {
  return (
    <div>
      <div className="card" style={{ marginBottom: 18 }}>
        <div className="section-header">
          <div>
            <h2 className="section-title">
              <Sliders size={20} color="var(--accent)" /> User Autonomy & Model Configuration
            </h2>
            <p style={{ margin: '4px 0 0', fontSize: '0.85rem', color: 'var(--text-muted)' }}>
              Users remain in control of when and how intelligent assistance participates.
            </p>
          </div>
          <button type="button" className="btn btn-sm" onClick={onResetDemo}>
            <RotateCcw size={14} /> Reset Sample Data
          </button>
        </div>

        <div className="form-grid" style={{ marginTop: 12 }}>
          <div className="field">
            <label htmlFor="ai-mode-select">AI Assistance Mode (Autonomy Level)</label>
            <select
              id="ai-mode-select"
              value={settings.aiMode}
              onChange={(e) => onUpdateSettings({ aiMode: e.target.value })}
            >
              <option value="active">Active Advisory (Show live suggestions)</option>
              <option value="on_demand">On-Demand Only (Show only when requested)</option>
              <option value="paused">Paused (100% Manual To-Do List)</option>
            </select>
          </div>

          <div className="field">
            <label htmlFor="reminder-cadence-select">Reminder Cadence (Optional Feature #4)</label>
            <select
              id="reminder-cadence-select"
              value={settings.reminderCadence}
              onChange={(e) => onUpdateSettings({ reminderCadence: e.target.value })}
            >
              <option value="proactive">Proactive (Advance deadline prep alerts)</option>
              <option value="balanced">Balanced (Daily check-in only)</option>
              <option value="minimal">Minimal (Gentle low-frequency nudges)</option>
            </select>
          </div>

          <div className="field">
            <label htmlFor="capacity-input">Structured Planner Daily Capacity (minutes)</label>
            <input
              id="capacity-input"
              type="number"
              min={60}
              max={720}
              step={30}
              value={settings.dailyCapacityMinutes}
              onChange={(e) =>
                onUpdateSettings({ dailyCapacityMinutes: Math.max(60, Number(e.target.value) || 240) })
              }
            />
          </div>

          <div className="field">
            <label htmlFor="reminder-time-input">Preferred Reminder Time</label>
            <input
              id="reminder-time-input"
              type="time"
              value={settings.preferredReminderTime}
              onChange={(e) => onUpdateSettings({ preferredReminderTime: e.target.value })}
            />
          </div>
        </div>
      </div>

      <div className="comparison-grid">
        {[USER_TYPES.STRUCTURED_PLANNER, USER_TYPES.ADAPTIVE_EXPLORER].map((typeKey) => {
          const model = USER_MODELS[typeKey];
          const isActive = activeUserType === typeKey;
          return (
            <div
              key={typeKey}
              className="card"
              style={{
                borderColor: isActive ? model.accentColor : 'var(--border)',
                borderWidth: isActive ? 2 : 1,
                marginTop: 0,
              }}
            >
              <div className="section-header">
                <div>
                  <span className="badge" style={{ background: model.softBg, color: model.accentColor }}>
                    <Users size={12} /> {model.badgeText}
                  </span>
                  <h3 style={{ margin: '8px 0 2px', fontSize: '1.1rem' }}>{model.name}</h3>
                  <div style={{ fontSize: '0.84rem', color: 'var(--text-muted)' }}>{model.personaName}</div>
                </div>
                <button
                  type="button"
                  className={`btn btn-sm ${isActive ? 'btn-primary' : ''}`}
                  onClick={() => onSelectUserType(typeKey)}
                >
                  {isActive ? 'Active Model' : 'Switch to Model'}
                </button>
              </div>

              <ModelSection title="Goals & Motivations" items={model.goalsAndMotivations} />
              <ModelSection title="Task Management Habits" items={model.taskManagementHabits} />
              <ModelSection title="Preferences & Interaction Patterns" items={model.preferencePatterns} />
              <ModelSection title="Needs & Potential Difficulties" items={model.needsAndDifficulties} />
              <ModelSection title="Preferred Assistance & Selected Features" items={model.preferredAssistance} />
            </div>
          );
        })}
      </div>
    </div>
  );
}

function ModelSection({ title, items }) {
  return (
    <div style={{ marginTop: 12 }}>
      <div style={{ fontSize: '0.82rem', fontWeight: 700, color: 'var(--text)' }}>{title}</div>
      <ul style={{ margin: '4px 0 0', paddingLeft: 18, fontSize: '0.82rem', color: 'var(--text-muted)' }}>
        {items.map((item) => (
          <li key={item} style={{ marginBottom: 3 }}>{item}</li>
        ))}
      </ul>
    </div>
  );
}
