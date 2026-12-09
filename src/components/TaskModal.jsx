import React, { useState, useEffect } from 'react';
import { X } from 'lucide-react';
import {
  CATEGORIES,
  PRIORITIES,
  ENERGY_LEVELS,
  TIME_OF_DAY_OPTIONS,
  USER_TYPES,
} from '../models/userModels.js';
import { getTodayIso } from '../engine/smartEngine.js';

export default function TaskModal({ isOpen, onClose, onSave, initialTask, userType }) {
  const [form, setForm] = useState({
    title: '',
    description: '',
    category: 'Academic',
    priority: 'medium',
    urgent: false,
    important: true,
    dueDate: getTodayIso(),
    dueTime: '17:00',
    estimatedMinutes: 30,
    energyRequired: 'medium',
    bestTimeOfDay: 'afternoon',
    recurring: false,
  });

  useEffect(() => {
    if (initialTask) {
      setForm({
        title: initialTask.title || '',
        description: initialTask.description || '',
        category: initialTask.category || 'Academic',
        priority: initialTask.priority || 'medium',
        urgent: Boolean(initialTask.urgent),
        important: Boolean(initialTask.important),
        dueDate: initialTask.dueDate || getTodayIso(),
        dueTime: initialTask.dueTime || '17:00',
        estimatedMinutes: initialTask.estimatedMinutes || 30,
        energyRequired: initialTask.energyRequired || 'medium',
        bestTimeOfDay: initialTask.bestTimeOfDay || 'afternoon',
        recurring: Boolean(initialTask.recurring),
      });
    } else {
      setForm({
        title: '',
        description: '',
        category: 'Academic',
        priority: 'medium',
        urgent: false,
        important: true,
        dueDate: getTodayIso(),
        dueTime: '17:00',
        estimatedMinutes: 30,
        energyRequired: 'medium',
        bestTimeOfDay: 'afternoon',
        recurring: false,
      });
    }
  }, [initialTask, isOpen]);

  if (!isOpen) return null;

  const isPlanner = userType === USER_TYPES.STRUCTURED_PLANNER;

  const handleSubmit = (e) => {
    e.preventDefault();
    if (!form.title.trim()) return;
    onSave({
      ...form,
      title: form.title.trim(),
      description: form.description.trim(),
      estimatedMinutes: Math.max(5, Number(form.estimatedMinutes) || 15),
    });
  };

  return (
    <div className="modal-backdrop" role="dialog" aria-modal="true" aria-label={initialTask ? 'Edit Task' : 'Add Task'}>
      <div className="modal-panel">
        <div className="section-header">
          <h2 className="section-title">{initialTask ? 'Edit Task' : 'Add New Task'}</h2>
          <button type="button" className="btn btn-sm" onClick={onClose} aria-label="Close modal">
            <X size={16} />
          </button>
        </div>

        <p style={{ fontSize: '0.82rem', color: 'var(--text-muted)', marginTop: 0 }}>
          {isPlanner
            ? 'Structured Planner focus: Due dates, priority, and estimated minutes drive your schedule & capacity bar.'
            : 'Adaptive Explorer focus: Estimated duration, energy level, and preferred time of day guide your flow matches.'}
        </p>

        <form onSubmit={handleSubmit}>
          <div className="field" style={{ marginBottom: 10 }}>
            <label htmlFor="task-title">Task Title *</label>
            <input
              id="task-title"
              type="text"
              required
              placeholder="e.g., Complete HCI Prototype Testing Notes"
              value={form.title}
              onChange={(e) => setForm({ ...form, title: e.target.value })}
            />
          </div>

          <div className="field" style={{ marginBottom: 12 }}>
            <label htmlFor="task-desc">Description</label>
            <textarea
              id="task-desc"
              rows={2}
              placeholder="Optional context or steps..."
              value={form.description}
              onChange={(e) => setForm({ ...form, description: e.target.value })}
            />
          </div>

          <div className="form-grid" style={{ marginBottom: 12 }}>
            <div className="field">
              <label htmlFor="task-category">Category</label>
              <select
                id="task-category"
                value={form.category}
                onChange={(e) => setForm({ ...form, category: e.target.value })}
              >
                {CATEGORIES.map((c) => (
                  <option key={c} value={c}>{c}</option>
                ))}
              </select>
            </div>

            <div className="field">
              <label htmlFor="task-minutes">Estimated Duration (minutes)</label>
              <input
                id="task-minutes"
                type="number"
                min={5}
                max={480}
                value={form.estimatedMinutes}
                onChange={(e) => setForm({ ...form, estimatedMinutes: e.target.value })}
              />
            </div>

            <div className="field">
              <label htmlFor="task-priority">Priority {isPlanner ? '(Primary)' : ''}</label>
              <select
                id="task-priority"
                value={form.priority}
                onChange={(e) => setForm({ ...form, priority: e.target.value })}
              >
                {PRIORITIES.map((p) => (
                  <option key={p} value={p}>{p.toUpperCase()}</option>
                ))}
              </select>
            </div>

            <div className="field">
              <label htmlFor="task-energy">Energy Required {!isPlanner ? '(Primary)' : ''}</label>
              <select
                id="task-energy"
                value={form.energyRequired}
                onChange={(e) => setForm({ ...form, energyRequired: e.target.value })}
              >
                {ENERGY_LEVELS.map((eLvl) => (
                  <option key={eLvl} value={eLvl}>{eLvl.toUpperCase()}</option>
                ))}
              </select>
            </div>

            <div className="field">
              <label htmlFor="task-due-date">Due Date</label>
              <input
                id="task-due-date"
                type="date"
                value={form.dueDate}
                onChange={(e) => setForm({ ...form, dueDate: e.target.value })}
              />
            </div>

            <div className="field">
              <label htmlFor="task-due-time">Due Time</label>
              <input
                id="task-due-time"
                type="time"
                value={form.dueTime}
                onChange={(e) => setForm({ ...form, dueTime: e.target.value })}
              />
            </div>

            <div className="field">
              <label htmlFor="task-time-of-day">Best Time of Day</label>
              <select
                id="task-time-of-day"
                value={form.bestTimeOfDay}
                onChange={(e) => setForm({ ...form, bestTimeOfDay: e.target.value })}
              >
                {TIME_OF_DAY_OPTIONS.map((tod) => (
                  <option key={tod} value={tod}>{tod}</option>
                ))}
              </select>
            </div>

            <div className="field" style={{ display: 'flex', flexDirection: 'column', justifyContent: 'center', gap: 6 }}>
              <label style={{ display: 'flex', alignItems: 'center', gap: 6, margin: 0, cursor: 'pointer' }}>
                <input
                  type="checkbox"
                  checked={form.urgent}
                  onChange={(e) => setForm({ ...form, urgent: e.target.checked })}
                />
                Urgent
              </label>
              <label style={{ display: 'flex', alignItems: 'center', gap: 6, margin: 0, cursor: 'pointer' }}>
                <input
                  type="checkbox"
                  checked={form.important}
                  onChange={(e) => setForm({ ...form, important: e.target.checked })}
                />
                Important
              </label>
              <label style={{ display: 'flex', alignItems: 'center', gap: 6, margin: 0, cursor: 'pointer' }}>
                <input
                  type="checkbox"
                  checked={form.recurring}
                  onChange={(e) => setForm({ ...form, recurring: e.target.checked })}
                />
                Recurring habit/chore
              </label>
            </div>
          </div>

          <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 10 }}>
            <button type="button" className="btn" onClick={onClose}>Cancel</button>
            <button type="submit" className="btn btn-primary">
              {initialTask ? 'Save Changes' : 'Create Task'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
