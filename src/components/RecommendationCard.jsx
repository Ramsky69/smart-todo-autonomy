import React, { useState } from 'react';
import { Check, SlidersHorizontal, XCircle, Sparkles } from 'lucide-react';
import { PRIORITIES, ENERGY_LEVELS, TIME_OF_DAY_OPTIONS } from '../models/userModels.js';

export default function RecommendationCard({
  recommendation,
  task,
  onAccept,
  onModify,
  onReject,
}) {
  const [isModifying, setIsModifying] = useState(false);
  const [isRejecting, setIsRejecting] = useState(false);
  const [rejectReason, setRejectReason] = useState('Not my priority right now');

  const [customPatch, setCustomPatch] = useState(() => ({
    title: task?.title || recommendation.taskTitle,
    priority: recommendation.proposedPatch.priority ?? task?.priority ?? 'medium',
    dueDate: recommendation.proposedPatch.dueDate ?? task?.dueDate ?? '',
    dueTime: recommendation.proposedPatch.dueTime ?? task?.dueTime ?? '',
    estimatedMinutes: recommendation.proposedPatch.estimatedMinutes ?? task?.estimatedMinutes ?? 30,
    energyRequired: recommendation.proposedPatch.energyRequired ?? task?.energyRequired ?? 'medium',
    bestTimeOfDay: recommendation.proposedPatch.bestTimeOfDay ?? task?.bestTimeOfDay ?? 'afternoon',
  }));

  const handleApplyModified = (e) => {
    e.preventDefault();
    const filtered = {};
    for (const field of recommendation.modifiableFields || []) {
      if (customPatch[field] !== undefined) {
        filtered[field] = field === 'estimatedMinutes'
          ? Math.max(5, Number(customPatch[field]) || 15)
          : customPatch[field];
      }
    }
    onModify(recommendation, filtered);
    setIsModifying(false);
  };

  return (
    <div className="rec-card" data-testid={`rec-card-${recommendation.id}`}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 8 }}>
        <span className="badge badge-accent">
          <Sparkles size={12} /> {recommendation.badge}
        </span>
        <span style={{ fontSize: '0.73rem', color: 'var(--text-muted)' }}>Advisory only</span>
      </div>

      <h4 className="rec-headline">{recommendation.headline}</h4>
      <p className="rec-reason">{recommendation.reasoning}</p>

      {!isModifying && !isRejecting && (
        <div className="rec-actions">
          <button
            type="button"
            className="btn btn-success btn-sm"
            onClick={() => onAccept(recommendation)}
          >
            <Check size={14} /> Accept
          </button>
          <button
            type="button"
            className="btn btn-sm"
            onClick={() => setIsModifying(true)}
          >
            <SlidersHorizontal size={14} /> Modify
          </button>
          <button
            type="button"
            className="btn btn-danger-outline btn-sm"
            onClick={() => setIsRejecting(true)}
          >
            <XCircle size={14} /> Reject
          </button>
        </div>
      )}

      {isModifying && (
        <form className="modify-box" onSubmit={handleApplyModified}>
          <div style={{ fontSize: '0.8rem', fontWeight: 700, marginBottom: 8 }}>
            Customize Before Applying (User Override)
          </div>
          <div className="form-grid" style={{ marginBottom: 10 }}>
            {recommendation.modifiableFields?.includes('title') && (
              <div className="field" style={{ gridColumn: '1 / -1' }}>
                <label>Task Title</label>
                <input
                  type="text"
                  value={customPatch.title}
                  onChange={(e) => setCustomPatch({ ...customPatch, title: e.target.value })}
                />
              </div>
            )}
            {recommendation.modifiableFields?.includes('priority') && (
              <div className="field">
                <label>Priority</label>
                <select
                  value={customPatch.priority}
                  onChange={(e) => setCustomPatch({ ...customPatch, priority: e.target.value })}
                >
                  {PRIORITIES.map((p) => (
                    <option key={p} value={p}>{p.toUpperCase()}</option>
                  ))}
                </select>
              </div>
            )}
            {recommendation.modifiableFields?.includes('dueDate') && (
              <div className="field">
                <label>Due Date</label>
                <input
                  type="date"
                  value={customPatch.dueDate}
                  onChange={(e) => setCustomPatch({ ...customPatch, dueDate: e.target.value })}
                />
              </div>
            )}
            {recommendation.modifiableFields?.includes('dueTime') && (
              <div className="field">
                <label>Due Time</label>
                <input
                  type="time"
                  value={customPatch.dueTime}
                  onChange={(e) => setCustomPatch({ ...customPatch, dueTime: e.target.value })}
                />
              </div>
            )}
            {recommendation.modifiableFields?.includes('estimatedMinutes') && (
              <div className="field">
                <label>Duration (mins)</label>
                <input
                  type="number"
                  min={5}
                  max={480}
                  value={customPatch.estimatedMinutes}
                  onChange={(e) => setCustomPatch({ ...customPatch, estimatedMinutes: e.target.value })}
                />
              </div>
            )}
            {recommendation.modifiableFields?.includes('energyRequired') && (
              <div className="field">
                <label>Energy Level</label>
                <select
                  value={customPatch.energyRequired}
                  onChange={(e) => setCustomPatch({ ...customPatch, energyRequired: e.target.value })}
                >
                  {ENERGY_LEVELS.map((lvl) => (
                    <option key={lvl} value={lvl}>{lvl.toUpperCase()}</option>
                  ))}
                </select>
              </div>
            )}
            {recommendation.modifiableFields?.includes('bestTimeOfDay') && (
              <div className="field">
                <label>Time of Day</label>
                <select
                  value={customPatch.bestTimeOfDay}
                  onChange={(e) => setCustomPatch({ ...customPatch, bestTimeOfDay: e.target.value })}
                >
                  {TIME_OF_DAY_OPTIONS.map((tod) => (
                    <option key={tod} value={tod}>{tod}</option>
                  ))}
                </select>
              </div>
            )}
          </div>
          <div className="rec-actions">
            <button type="submit" className="btn btn-primary btn-sm">Apply My Version</button>
            <button type="button" className="btn btn-sm" onClick={() => setIsModifying(false)}>Cancel</button>
          </div>
        </form>
      )}

      {isRejecting && (
        <div className="modify-box">
          <div className="field" style={{ marginBottom: 8 }}>
            <label>Optional reason (helps document user autonomy)</label>
            <select value={rejectReason} onChange={(e) => setRejectReason(e.target.value)}>
              <option value="Not my priority right now">Not my priority right now</option>
              <option value="Timing does not fit my schedule">Timing does not fit my schedule</option>
              <option value="I prefer my current plan">I prefer my current plan</option>
              <option value="Task effort estimate differs">Task effort estimate differs</option>
            </select>
          </div>
          <div className="rec-actions">
            <button
              type="button"
              className="btn btn-danger-outline btn-sm"
              onClick={() => onReject(recommendation, rejectReason)}
            >
              Confirm Reject
            </button>
            <button type="button" className="btn btn-sm" onClick={() => setIsRejecting(false)}>
              Back
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
