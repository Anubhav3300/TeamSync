import { useState, useMemo, useRef, useEffect, useCallback } from 'react';
import { X, Plus, ListTodo, AlertCircle } from 'lucide-react';
import { getTodayKey } from '../../utils/dateUtils';
import { validateTaskForm } from '../../utils/taskUtils';

function CreateTaskModalContent({
  onClose,
  onAddTask,
  projects = [],
  defaultStatus = 'TO DO',
  defaultDueDate = ''
}) {
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [projectId, setProjectId] = useState(projects[0]?.id || 'proj-1');
  const [status, setStatus] = useState(defaultStatus || 'TO DO');
  const [priority, setPriority] = useState('HIGH');
  const [assigneeName, setAssigneeName] = useState('');
  const [dueDate, setDueDate] = useState(() => defaultDueDate || getTodayKey());
  const [errors, setErrors] = useState({});

  const titleInputRef = useRef(null);

  useEffect(() => {
    titleInputRef.current?.focus();
  }, []);

  const selectedProject = useMemo(
    () => projects.find((p) => p.id === projectId) || projects[0],
    [projects, projectId]
  );

  const projectAssignees = useMemo(() => {
    const map = new Map();
    const addMember = (raw) => {
      if (!raw) return;
      if (typeof raw === 'string') {
        const trimmed = raw.trim();
        if (trimmed) {
          map.set(trimmed.toLowerCase(), {
            id: 'usr-' + trimmed.toLowerCase().replace(/\s+/g, '-'),
            name: trimmed
          });
        }
      } else if (raw.name) {
        map.set(raw.name.toLowerCase(), {
          id: raw.id || 'usr-' + raw.name.toLowerCase().replace(/\s+/g, '-'),
          name: raw.name
        });
      }
    };

    if (selectedProject) {
      if (selectedProject.manager) addMember(selectedProject.manager);
      if (Array.isArray(selectedProject.members)) selectedProject.members.forEach(addMember);
    }

    if (map.size === 0) {
      map.set('lead', { id: 'usr-lead', name: 'Team Lead' });
    }

    return Array.from(map.values());
  }, [selectedProject]);

  const handleSubmit = useCallback(
    (e) => {
      e.preventDefault();
      const validation = validateTaskForm({ title, dueDate });
      if (!validation.isValid) {
        setErrors(validation.errors);
        if (validation.errors.title) {
          titleInputRef.current?.focus();
        }
        return;
      }

      const chosenAssignee =
        projectAssignees.find((m) => m.name === assigneeName || m.id === assigneeName) ||
        projectAssignees[0] || { id: 'usr-1', name: 'Unassigned' };

      const newTask = {
        id: 'tsk-' + Date.now(),
        title: title.trim(),
        description: description.trim() || 'No additional details.',
        projectId: selectedProject?.id,
        projectName: selectedProject?.name || 'General Initiative',
        status: status || 'TO DO',
        priority,
        assigneeId: chosenAssignee.id,
        assigneeName: chosenAssignee.name,
        assigneeAvatar: null,
        dueDate,
        commentsCount: 0,
        attachmentsCount: 0,
        subtasks: [],
        comments: []
      };

      onAddTask(newTask);
      onClose();
    },
    [title, dueDate, description, selectedProject, status, priority, assigneeName, projectAssignees, onAddTask, onClose]
  );

  return (
    <div className="modal-overlay" onClick={onClose}>
      <div className="modal-card" onClick={(e) => e.stopPropagation()} role="dialog" aria-modal="true" aria-label="Create New Task">
        <div className="modal-header">
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
            <ListTodo size={20} style={{ color: 'var(--primary)' }} />
            <h3 className="modal-title">Create New Task</h3>
          </div>
          <button type="button" className="modal-close-btn" onClick={onClose} title="Close" aria-label="Close">
            <X size={18} />
          </button>
        </div>

        <form onSubmit={handleSubmit} noValidate>
          <div className="modal-body">
            <div className="form-group">
              <label className="form-label" htmlFor="create-task-title">Task Title *</label>
              <input
                id="create-task-title"
                ref={titleInputRef}
                type="text"
                className={`form-input ${errors.title ? 'input-error' : ''}`}
                placeholder="e.g. Implement OAuth2 Refresh Token Rotation"
                value={title}
                onChange={(e) => {
                  setTitle(e.target.value);
                  if (errors.title) setErrors((prev) => ({ ...prev, title: undefined }));
                }}
              />
              {errors.title && (
                <span className="field-error-text">
                  <AlertCircle size={12} /> {errors.title}
                </span>
              )}
            </div>

            <div className="form-row">
              <div className="form-group">
                <label className="form-label" htmlFor="create-task-project">Project *</label>
                <select
                  id="create-task-project"
                  className="form-select"
                  value={projectId}
                  onChange={(e) => {
                    setProjectId(e.target.value);
                    setAssigneeName('');
                  }}
                >
                  {projects.map((p) => (
                    <option key={p.id} value={p.id}>{p.name}</option>
                  ))}
                </select>
              </div>

              <div className="form-group">
                <label className="form-label" htmlFor="create-task-assignee">Assignee</label>
                <select
                  id="create-task-assignee"
                  className="form-select"
                  value={assigneeName}
                  onChange={(e) => setAssigneeName(e.target.value)}
                >
                  <option value="">Select an assignee...</option>
                  {projectAssignees.map((mem) => (
                    <option key={mem.id} value={mem.name}>{mem.name}</option>
                  ))}
                </select>
              </div>
            </div>

            <div className="form-row">
              <div className="form-group">
                <label className="form-label" htmlFor="create-task-status">Status Stage</label>
                <select
                  id="create-task-status"
                  className="form-select"
                  value={status}
                  onChange={(e) => setStatus(e.target.value)}
                >
                  <option value="TO DO">TO DO</option>
                  <option value="IN PROGRESS">IN PROGRESS</option>
                  <option value="REVIEW">REVIEW</option>
                  <option value="DONE">DONE</option>
                </select>
              </div>

              <div className="form-group">
                <label className="form-label" htmlFor="create-task-priority">Priority</label>
                <select
                  id="create-task-priority"
                  className="form-select"
                  value={priority}
                  onChange={(e) => setPriority(e.target.value)}
                >
                  <option value="HIGH">High Priority</option>
                  <option value="MED">Medium Priority</option>
                  <option value="LOW">Low Priority</option>
                </select>
              </div>

              <div className="form-group">
                <label className="form-label" htmlFor="create-task-duedate">Due Date *</label>
                <input
                  id="create-task-duedate"
                  type="date"
                  className={`form-input ${errors.dueDate ? 'input-error' : ''}`}
                  value={dueDate}
                  onChange={(e) => {
                    setDueDate(e.target.value);
                    if (errors.dueDate) setErrors((prev) => ({ ...prev, dueDate: undefined }));
                  }}
                />
                {errors.dueDate && (
                  <span className="field-error-text">
                    <AlertCircle size={12} /> {errors.dueDate}
                  </span>
                )}
              </div>
            </div>

            <div className="form-group">
              <label className="form-label" htmlFor="create-task-desc">Description & Acceptance Criteria</label>
              <textarea
                id="create-task-desc"
                className="form-textarea"
                rows="3"
                placeholder="Detail technical requirements, expected deliverables..."
                value={description}
                onChange={(e) => setDescription(e.target.value)}
              />
            </div>
          </div>

          <div className="modal-footer">
            <button type="button" className="btn-secondary" onClick={onClose}>
              Cancel
            </button>
            <button type="submit" className="btn-primary" style={{ display: 'inline-flex', alignItems: 'center', gap: '6px' }}>
              <Plus size={16} />
              <span>Create Task</span>
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

function CreateTaskModal(props) {
  if (!props.isOpen) return null;
  return (
    <CreateTaskModalContent
      key={`${props.defaultStatus || 'TO DO'}-${props.defaultDueDate || 'default'}`}
      {...props}
    />
  );
}

export default CreateTaskModal;
