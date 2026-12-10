import { useState, useRef, useCallback } from 'react';
import {
  X,
  Trash2,
  Save,
  CheckSquare,
  MessageSquare,
  Plus,
  History,
  AlertCircle,
  CheckCircle2,
  Edit3,
  RotateCcw
} from 'lucide-react';
import { formatActivityTimestamp, getRelativeDeadlineLabel, isTaskOverdue } from '../../utils/dateUtils';
import { getPriorityMeta, normalizePriority, validateTaskForm } from '../../utils/taskUtils';

function TaskDetailsModalContent({
  task,
  onClose,
  onUpdateTask,
  onUpdateStatus,
  onAddComment,
  onToggleSubtask,
  onAddSubtask,
  onDeleteTask,
  currentUser,
  teamMembers = []
}) {
  const [editedTitle, setEditedTitle] = useState(task.title || '');
  const [editedDescription, setEditedDescription] = useState(task.description || '');
  const [editedStatus, setEditedStatus] = useState(task.status || 'TO DO');
  const [editedPriority, setEditedPriority] = useState(normalizePriority(task.priority));
  const [editedAssigneeId, setEditedAssigneeId] = useState(task.assigneeId || '');
  const [editedDueDate, setEditedDueDate] = useState(task.dueDate || '');
  const [errors, setErrors] = useState({});

  const [commentText, setCommentText] = useState('');
  const [newSubtaskText, setNewSubtaskText] = useState('');
  const [activeBottomTab, setActiveBottomTab] = useState('history');

  const titleInputRef = useRef(null);
  const commentInputRef = useRef(null);

  const overdue = isTaskOverdue({ ...task, status: editedStatus, dueDate: editedDueDate });
  const priorityMeta = getPriorityMeta(editedPriority);
  const activityHistory = Array.isArray(task.activityHistory) ? task.activityHistory : [];
  const comments = Array.isArray(task.comments) ? task.comments : [];
  const subtasks = Array.isArray(task.subtasks) ? task.subtasks : [];

  const handleSaveChanges = useCallback(() => {
    const validation = validateTaskForm({ title: editedTitle, dueDate: editedDueDate });
    if (!validation.isValid) {
      setErrors(validation.errors);
      if (validation.errors.title) titleInputRef.current?.focus();
      return;
    }

    const selectedMember = teamMembers.find((m) => m.id === editedAssigneeId);
    const updatedTask = {
      ...task,
      title: editedTitle.trim(),
      description: editedDescription.trim(),
      status: editedStatus,
      priority: normalizePriority(editedPriority),
      assigneeId: editedAssigneeId || task.assigneeId,
      assigneeName: selectedMember ? selectedMember.name : task.assigneeName || 'Unassigned',
      assigneeAvatar: selectedMember ? selectedMember.avatar : task.assigneeAvatar,
      dueDate: editedDueDate || task.dueDate
    };

    if (onUpdateTask) {
      onUpdateTask(updatedTask);
    } else if (onUpdateStatus && editedStatus !== task.status) {
      onUpdateStatus(task.id, editedStatus);
    }
    onClose();
  }, [
    editedTitle,
    editedDescription,
    editedStatus,
    editedPriority,
    editedAssigneeId,
    editedDueDate,
    teamMembers,
    task,
    onUpdateTask,
    onUpdateStatus,
    onClose
  ]);

  const handleCommentSubmit = useCallback(
    (e) => {
      e.preventDefault();
      if (!commentText.trim()) {
        commentInputRef.current?.focus();
        return;
      }
      onAddComment(task.id, {
        id: 'c-' + Date.now(),
        author: currentUser?.name || 'You',
        time: 'Just now',
        text: commentText.trim()
      });
      setCommentText('');
    },
    [commentText, onAddComment, task.id, currentUser]
  );

  const handleSubtaskSubmit = useCallback(
    (e) => {
      e.preventDefault();
      if (!newSubtaskText.trim()) return;
      onAddSubtask(task.id, newSubtaskText.trim());
      setNewSubtaskText('');
    },
    [newSubtaskText, onAddSubtask, task.id]
  );

  const getActivityBadge = (action) => {
    if (action === 'completed') {
      return { icon: <CheckCircle2 size={13} />, label: 'Completed', className: 'act-completed' };
    }
    if (action === 'reopened') {
      return { icon: <RotateCcw size={13} />, label: 'Reopened', className: 'act-reopened' };
    }
    if (action === 'created') {
      return { icon: <Plus size={13} />, label: 'Created', className: 'act-created' };
    }
    return { icon: <Edit3 size={13} />, label: 'Updated', className: 'act-updated' };
  };

  return (
    <div className="modal-overlay" onClick={onClose}>
      <div
        className="modal-card"
        style={{ maxWidth: '640px' }}
        onClick={(e) => e.stopPropagation()}
        role="dialog"
        aria-modal="true"
        aria-label="Task Details"
      >
        <div className="modal-header">
          <div style={{ display: 'flex', alignItems: 'center', gap: '10px', flexWrap: 'wrap' }}>
            <select
              aria-label="Task priority"
              style={{
                padding: '4px 8px',
                borderRadius: '6px',
                border: '1px solid var(--border)',
                background: 'var(--bg-surface)',
                color: priorityMeta.color,
                fontWeight: 700,
                fontSize: '0.75rem',
                cursor: 'pointer'
              }}
              value={editedPriority}
              onChange={(e) => setEditedPriority(e.target.value)}
            >
              <option value="HIGH">HIGH PRIORITY</option>
              <option value="MED">MED PRIORITY</option>
              <option value="LOW">LOW PRIORITY</option>
            </select>

            <span style={{ fontSize: '0.85rem', color: 'var(--text-muted)' }}>{task.projectName}</span>

            {overdue && <span className="overdue-inline-badge">Overdue</span>}
            {!overdue && editedDueDate && editedStatus !== 'DONE' && (
              <span className="deadline-relative-tag">
                {getRelativeDeadlineLabel(editedDueDate, editedStatus)}
              </span>
            )}
          </div>
          <button type="button" className="modal-close-btn" onClick={onClose} title="Close" aria-label="Close">
            <X size={18} />
          </button>
        </div>

        <div className="modal-body" style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
          <div className="form-group">
            <label className="form-label" htmlFor="edit-task-title" style={{ fontSize: '0.75rem' }}>
              Task Title *
            </label>
            <input
              id="edit-task-title"
              ref={titleInputRef}
              type="text"
              className={`form-input ${errors.title ? 'input-error' : ''}`}
              style={{ fontSize: '1.02rem', fontWeight: 700 }}
              value={editedTitle}
              onChange={(e) => {
                setEditedTitle(e.target.value);
                if (errors.title) setErrors((prev) => ({ ...prev, title: undefined }));
              }}
            />
            {errors.title && (
              <span className="field-error-text">
                <AlertCircle size={12} /> {errors.title}
              </span>
            )}
          </div>

          <div className="task-details-meta-grid">
            <div>
              <label style={{ fontSize: '0.72rem', color: 'var(--text-subtle)', display: 'block', marginBottom: '4px', fontWeight: 600 }}>
                STATUS
              </label>
              <select
                className="form-select"
                style={{ fontSize: '0.82rem', padding: '5px 8px' }}
                value={editedStatus}
                onChange={(e) => setEditedStatus(e.target.value)}
              >
                <option value="TO DO">TO DO</option>
                <option value="IN PROGRESS">IN PROGRESS</option>
                <option value="REVIEW">REVIEW</option>
                <option value="DONE">DONE</option>
              </select>
            </div>

            <div>
              <label style={{ fontSize: '0.72rem', color: 'var(--text-subtle)', display: 'block', marginBottom: '4px', fontWeight: 600 }}>
                ASSIGNEE
              </label>
              <select
                className="form-select"
                style={{ fontSize: '0.82rem', padding: '5px 8px' }}
                value={editedAssigneeId}
                onChange={(e) => setEditedAssigneeId(e.target.value)}
              >
                <option value="">{task.assigneeName || 'Unassigned'}</option>
                {teamMembers.map((m) => (
                  <option key={m.id} value={m.id}>
                    {m.name}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label style={{ fontSize: '0.72rem', color: 'var(--text-subtle)', display: 'block', marginBottom: '4px', fontWeight: 600 }}>
                DUE DATE *
              </label>
              <input
                type="date"
                className={`form-input ${errors.dueDate ? 'input-error' : ''}`}
                style={{ fontSize: '0.82rem', padding: '5px 8px' }}
                value={editedDueDate}
                onChange={(e) => {
                  setEditedDueDate(e.target.value);
                  if (errors.dueDate) setErrors((prev) => ({ ...prev, dueDate: undefined }));
                }}
              />
              {errors.dueDate && (
                <span className="field-error-text">
                  <AlertCircle size={11} /> {errors.dueDate}
                </span>
              )}
            </div>
          </div>

          <div className="form-group">
            <label className="form-label" style={{ fontSize: '0.75rem' }}>Description & Notes</label>
            <textarea
              className="form-textarea"
              rows="2"
              placeholder="Add details, links, or notes..."
              value={editedDescription}
              onChange={(e) => setEditedDescription(e.target.value)}
            />
          </div>

          <div>
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '8px' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                <CheckSquare size={15} style={{ color: 'var(--primary)' }} />
                <h4 style={{ fontSize: '0.88rem', fontWeight: 700, color: 'var(--text-main)' }}>
                  Checklist & Subtasks
                </h4>
              </div>
              <span style={{ fontSize: '0.75rem', color: 'var(--text-subtle)' }}>
                {subtasks.filter((s) => s.done ?? s.completed).length} of {subtasks.length} completed
              </span>
            </div>

            <div style={{ display: 'flex', flexDirection: 'column', gap: '6px' }}>
              {subtasks.map((st) => {
                const isSubtaskDone = Boolean(st.done ?? st.completed);
                const label = st.text || st.title;
                return (
                  <label
                    key={st.id}
                    style={{
                      display: 'flex',
                      alignItems: 'center',
                      gap: '8px',
                      padding: '8px 12px',
                      background: 'var(--bg-subtle)',
                      borderRadius: '6px',
                      cursor: 'pointer',
                      fontSize: '0.85rem'
                    }}
                  >
                    <input
                      type="checkbox"
                      checked={isSubtaskDone}
                      onChange={() => onToggleSubtask(task.id, st.id)}
                    />
                    <span
                      style={{
                        textDecoration: isSubtaskDone ? 'line-through' : 'none',
                        color: isSubtaskDone ? 'var(--text-muted)' : 'var(--text-main)'
                      }}
                    >
                      {label}
                    </span>
                  </label>
                );
              })}
            </div>

            <form onSubmit={handleSubtaskSubmit} style={{ display: 'flex', gap: '8px', marginTop: '8px' }}>
              <input
                type="text"
                className="form-input"
                style={{ padding: '6px 12px', fontSize: '0.82rem' }}
                placeholder="Add an item to the checklist..."
                value={newSubtaskText}
                onChange={(e) => setNewSubtaskText(e.target.value)}
              />
              <button type="submit" className="btn-secondary btn-sm" style={{ display: 'inline-flex', alignItems: 'center', gap: '4px' }}>
                <Plus size={13} />
                <span>Add</span>
              </button>
            </form>
          </div>

          <div className="task-modal-activity-tabs">
            <div className="task-activity-tab-header" role="tablist">
              <button
                type="button"
                role="tab"
                aria-selected={activeBottomTab === 'history'}
                className={`task-tab-btn ${activeBottomTab === 'history' ? 'active' : ''}`}
                onClick={() => setActiveBottomTab('history')}
              >
                <History size={14} />
                <span>Activity History ({activityHistory.length})</span>
              </button>
              <button
                type="button"
                role="tab"
                aria-selected={activeBottomTab === 'comments'}
                className={`task-tab-btn ${activeBottomTab === 'comments' ? 'active' : ''}`}
                onClick={() => setActiveBottomTab('comments')}
              >
                <MessageSquare size={14} />
                <span>Comments ({comments.length})</span>
              </button>
            </div>

            {activeBottomTab === 'history' ? (
              <div className="task-history-timeline">
                {activityHistory.length === 0 ? (
                  <p style={{ fontSize: '0.82rem', color: 'var(--text-subtle)' }}>
                    No activity recorded yet. Changes to this task appear here automatically.
                  </p>
                ) : (
                  activityHistory.map((entry) => {
                    const badge = getActivityBadge(entry.action);
                    return (
                      <div key={entry.id} className="task-history-item">
                        <div className={`task-history-icon ${badge.className}`}>{badge.icon}</div>
                        <div className="task-history-body">
                          <div className="task-history-top">
                            <span className={`task-history-badge ${badge.className}`}>{badge.label}</span>
                            <span className="task-history-actor">{entry.actor}</span>
                            <time className="task-history-time">{formatActivityTimestamp(entry.timestamp)}</time>
                          </div>
                          <p className="task-history-detail">{entry.detail}</p>
                        </div>
                      </div>
                    );
                  })
                )}
              </div>
            ) : (
              <div>
                <div style={{ display: 'flex', flexDirection: 'column', gap: '8px', maxHeight: '160px', overflowY: 'auto' }}>
                  {comments.length === 0 ? (
                    <p style={{ fontSize: '0.82rem', color: 'var(--text-subtle)' }}>
                      No comments yet. Be the first to leave one!
                    </p>
                  ) : (
                    comments.map((c) => (
                      <div key={c.id} style={{ padding: '10px', background: 'var(--bg-subtle)', borderRadius: '8px' }}>
                        <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '4px' }}>
                          <span style={{ fontSize: '0.82rem', fontWeight: 700 }}>{c.author}</span>
                          <span style={{ fontSize: '0.72rem', color: 'var(--text-subtle)' }}>{c.time}</span>
                        </div>
                        <p style={{ fontSize: '0.82rem', color: 'var(--text-muted)', margin: 0 }}>{c.text}</p>
                      </div>
                    ))
                  )}
                </div>

                <form onSubmit={handleCommentSubmit} style={{ display: 'flex', gap: '8px', marginTop: '10px' }}>
                  <input
                    ref={commentInputRef}
                    type="text"
                    className="form-input"
                    placeholder="Write a comment..."
                    value={commentText}
                    onChange={(e) => setCommentText(e.target.value)}
                  />
                  <button type="submit" className="btn-primary btn-sm">Post</button>
                </form>
              </div>
            )}
          </div>
        </div>

        <div className="modal-footer" style={{ justifyContent: 'space-between', alignItems: 'center' }}>
          <button
            type="button"
            style={{
              color: 'var(--danger)',
              fontSize: '0.85rem',
              fontWeight: 600,
              background: 'none',
              border: 'none',
              cursor: 'pointer',
              display: 'inline-flex',
              alignItems: 'center',
              gap: '4px'
            }}
            onClick={() => {
              if (window.confirm('Are you sure you want to delete this task?')) {
                onDeleteTask(task.id);
                onClose();
              }
            }}
          >
            <Trash2 size={14} />
            <span>Delete Task</span>
          </button>

          <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
            <button type="button" className="btn-secondary" onClick={onClose}>
              Close
            </button>
            <button
              type="button"
              className="btn-primary"
              onClick={handleSaveChanges}
              style={{ display: 'inline-flex', alignItems: 'center', gap: '6px' }}
            >
              <Save size={15} />
              <span>Save Changes</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

function TaskDetailsModal({ isOpen, task, ...rest }) {
  if (!isOpen || !task) return null;
  return <TaskDetailsModalContent key={task.id} task={task} {...rest} />;
}

export default TaskDetailsModal;
