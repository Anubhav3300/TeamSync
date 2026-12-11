import { useState, useEffect, useMemo, useCallback, useRef } from 'react';
import {
  Search,
  Plus,
  Trash2,
  Filter,
  RotateCcw,
  ListTodo,
  User,
  Calendar,
  Kanban,
  Table,
  AlertCircle,
  Clock,
  RefreshCw,
  X,
  History,
  BookOpen
} from 'lucide-react';
import { getRelativeDeadlineLabel, isTaskOverdue } from '../utils/dateUtils';
import {
  filterTasksByDeadlineScope,
  getDeadlineSummary,
  getPriorityMeta
} from '../utils/taskUtils';

const DEADLINE_FILTERS = [
  { id: 'ALL', label: 'All' },
  { id: 'TODAY', label: 'Today' },
  { id: 'THIS_WEEK', label: 'This Week' },
  { id: 'OVERDUE', label: 'Overdue' },
  { id: 'UPCOMING', label: 'Upcoming' }
];

function TasksView({
  tasks = [],
  projects = [],
  onOpenCreateTask,
  onTaskClick,
  onToggleTaskComplete,
  onDeleteTask,
  searchQuery,
  setSearchQuery,
  onSwitchToKanbanView,
  initialDeadlineFilter = 'ALL',
  onDeadlineFilterChange,
  initialProjectFilter = 'ALL',
  onProjectFilterChange,
  onSyncTasks,
  onOpenTaskLibrary,
  syncStatus = { status: 'idle', error: null }
}) {
  const [statusFilter, setStatusFilter] = useState('ALL');
  const [priorityFilter, setPriorityFilter] = useState('ALL');
  const [localProjectFilter, setLocalProjectFilter] = useState(initialProjectFilter);
  const [localDeadlineFilter, setLocalDeadlineFilter] = useState(initialDeadlineFilter);
  const [localSearch, setLocalSearch] = useState(searchQuery || '');

  const searchInputRef = useRef(null);

  const activeSearch = setSearchQuery ? (searchQuery ?? '') : localSearch;
  const deadlineFilter = onDeadlineFilterChange ? initialDeadlineFilter : localDeadlineFilter;
  const projectFilter = onProjectFilterChange ? initialProjectFilter : localProjectFilter;

  const setDeadlineFilter = useCallback(
    (next) => {
      if (onDeadlineFilterChange) onDeadlineFilterChange(next);
      else setLocalDeadlineFilter(next);
    },
    [onDeadlineFilterChange]
  );

  const setProjectFilter = useCallback(
    (next) => {
      if (onProjectFilterChange) onProjectFilterChange(next);
      else setLocalProjectFilter(next);
    },
    [onProjectFilterChange]
  );

  // Press '/' outside inputs to quickly focus task search
  useEffect(() => {
    const handleKeyDown = (e) => {
      if (
        e.key === '/' &&
        document.activeElement?.tagName !== 'INPUT' &&
        document.activeElement?.tagName !== 'TEXTAREA' &&
        document.activeElement?.tagName !== 'SELECT'
      ) {
        e.preventDefault();
        searchInputRef.current?.focus();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, []);

  const handleSearchChange = useCallback(
    (val) => {
      if (setSearchQuery) {
        setSearchQuery(val);
      } else {
        setLocalSearch(val);
      }
    },
    [setSearchQuery]
  );

  const handleClearSearch = useCallback(() => {
    handleSearchChange('');
    searchInputRef.current?.focus();
  }, [handleSearchChange]);

  const handleResetFilters = useCallback(() => {
    setStatusFilter('ALL');
    setPriorityFilter('ALL');
    setProjectFilter('ALL');
    setDeadlineFilter('ALL');
    handleSearchChange('');
  }, [handleSearchChange, setDeadlineFilter, setProjectFilter]);

  const deadlineSummary = useMemo(() => getDeadlineSummary(tasks), [tasks]);

  const query = activeSearch.toLowerCase().trim();

  const filteredTasks = useMemo(() => {
    const scopedByDeadline = filterTasksByDeadlineScope(tasks, deadlineFilter);

    return scopedByDeadline.filter((t) => {
      if (query) {
        const matchesSearch =
          t.title?.toLowerCase().includes(query) ||
          t.description?.toLowerCase().includes(query) ||
          t.projectName?.toLowerCase().includes(query) ||
          t.assigneeName?.toLowerCase().includes(query);
        if (!matchesSearch) return false;
      }

      if (statusFilter !== 'ALL' && t.status !== statusFilter) return false;
      if (priorityFilter !== 'ALL' && getPriorityMeta(t.priority).key !== priorityFilter) {
        return false;
      }
      if (projectFilter !== 'ALL' && t.projectId !== projectFilter) return false;
      return true;
    });
  }, [tasks, deadlineFilter, query, statusFilter, priorityFilter, projectFilter]);

  const hasActiveFilters =
    statusFilter !== 'ALL' ||
    priorityFilter !== 'ALL' ||
    projectFilter !== 'ALL' ||
    deadlineFilter !== 'ALL' ||
    Boolean(query);

  const getDeadlineCount = (id) => {
    if (id === 'ALL') return tasks.length;
    if (id === 'TODAY') return deadlineSummary.dueToday;
    if (id === 'THIS_WEEK') return deadlineSummary.thisWeek;
    if (id === 'OVERDUE') return deadlineSummary.overdue;
    if (id === 'UPCOMING') return deadlineSummary.upcoming;
    return 0;
  };

  return (
    <section className="page-content" aria-label="Task Deliverables">
      <header className="page-header">
        <div className="page-title-group">
          <div style={{ display: 'flex', alignItems: 'center', gap: '10px', flexWrap: 'wrap' }}>
            <h1>Task Deliverables ({filteredTasks.length})</h1>
            {deadlineSummary.overdue > 0 && (
              <span className="deadline-pill-alert overdue">
                <AlertCircle size={13} />
                <span>{deadlineSummary.overdue} Overdue</span>
              </span>
            )}
            {deadlineSummary.dueToday > 0 && (
              <span className="deadline-pill-alert today">
                <Clock size={13} />
                <span>{deadlineSummary.dueToday} Due Today</span>
              </span>
            )}
          </div>
          <p>Track deadlines, priority urgency, and activity history across all project deliverables.</p>
        </div>

        <div className="page-header-actions">
          <div className="view-switcher-pill">
            <button type="button" className="view-switcher-btn active">
              <Table size={14} />
              <span>Table</span>
            </button>
            <button
              type="button"
              onClick={onSwitchToKanbanView}
              className="view-switcher-btn"
              title="Open Kanban Board"
            >
              <Kanban size={14} />
              <span>Kanban Board</span>
            </button>
          </div>

          <div className="nav-search-container" style={{ width: '220px' }}>
            <Search size={15} style={{ color: 'var(--text-subtle)', flexShrink: 0 }} />
            <input
              ref={searchInputRef}
              type="text"
              className="nav-search-input"
              placeholder="Search tasks ( / )"
              aria-label="Search tasks"
              value={activeSearch}
              onChange={(e) => handleSearchChange(e.target.value)}
            />
            {activeSearch && (
              <button
                type="button"
                onClick={handleClearSearch}
                className="icon-clear-btn"
                title="Clear search"
                aria-label="Clear search"
              >
                <X size={13} />
              </button>
            )}
          </div>

          {onOpenTaskLibrary && (
            <button
              type="button"
              className="btn-secondary btn-sm"
              onClick={onOpenTaskLibrary}
              title="Browse New Task Library (DummyJSON)"
              style={{ display: 'inline-flex', alignItems: 'center', gap: '6px' }}
            >
              <BookOpen size={14} />
              <span>Task Library</span>
            </button>
          )}

          {onSyncTasks && (
            <button
              type="button"
              className="btn-secondary btn-sm"
              onClick={onSyncTasks}
              disabled={syncStatus.status === 'loading'}
              title="Sync tasks state"
              style={{ display: 'inline-flex', alignItems: 'center', gap: '6px' }}
            >
              <RefreshCw
                size={14}
                className={syncStatus.status === 'loading' ? 'spin-icon' : ''}
              />
              <span>{syncStatus.status === 'loading' ? 'Syncing...' : 'Sync'}</span>
            </button>
          )}

          <button
            type="button"
            className="btn-primary"
            onClick={() => onOpenCreateTask('TO DO')}
            style={{ display: 'inline-flex', alignItems: 'center', gap: '6px' }}
          >
            <Plus size={16} />
            <span>Create Task</span>
          </button>
        </div>
      </header>

      {syncStatus.status === 'failed' && syncStatus.error && (
        <div className="inline-error-banner" role="alert">
          <AlertCircle size={15} />
          <span>Sync warning: {syncStatus.error}</span>
        </div>
      )}

      <div className="tasks-filter-panel">
        <div className="deadline-filter-pills-row" role="tablist" aria-label="Filter tasks by deadline">
          {DEADLINE_FILTERS.map((item) => {
            const count = getDeadlineCount(item.id);
            const isOverduePill = item.id === 'OVERDUE' && count > 0;
            return (
              <button
                key={item.id}
                type="button"
                role="tab"
                aria-selected={deadlineFilter === item.id}
                className={`deadline-scope-pill ${deadlineFilter === item.id ? 'active' : ''} ${
                  isOverduePill ? 'has-overdue' : ''
                }`}
                onClick={() => setDeadlineFilter(item.id)}
              >
                <span>{item.label}</span>
                <span className="pill-count-badge">{count}</span>
              </button>
            );
          })}
        </div>

        <div className="tasks-dropdown-filters">
          <div style={{ display: 'flex', alignItems: 'center', gap: '6px', color: 'var(--text-muted)', fontSize: '0.82rem', fontWeight: 600 }}>
            <Filter size={14} />
            <span>Refine:</span>
          </div>

          <select
            className="form-select"
            aria-label="Filter by status"
            style={{ width: '145px' }}
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
          >
            <option value="ALL">Status: All</option>
            <option value="TO DO">TO DO</option>
            <option value="IN PROGRESS">IN PROGRESS</option>
            <option value="REVIEW">REVIEW</option>
            <option value="DONE">DONE</option>
          </select>

          <select
            className="form-select"
            aria-label="Filter by priority"
            style={{ width: '145px' }}
            value={priorityFilter}
            onChange={(e) => setPriorityFilter(e.target.value)}
          >
            <option value="ALL">Priority: All</option>
            <option value="HIGH">High Priority</option>
            <option value="MED">Medium Priority</option>
            <option value="LOW">Low Priority</option>
          </select>

          <select
            className="form-select"
            aria-label="Filter by project"
            style={{ width: '170px' }}
            value={projectFilter}
            onChange={(e) => setProjectFilter(e.target.value)}
          >
            <option value="ALL">Project: All</option>
            {projects.map((p) => (
              <option key={p.id} value={p.id}>
                {p.name}
              </option>
            ))}
          </select>

          {hasActiveFilters && (
            <button
              type="button"
              className="btn-secondary btn-sm"
              style={{ display: 'inline-flex', alignItems: 'center', gap: '4px' }}
              onClick={handleResetFilters}
            >
              <RotateCcw size={12} />
              <span>Reset</span>
            </button>
          )}
        </div>
      </div>

      <div className="card" style={{ padding: '0', overflowX: 'auto' }}>
        <table className="projects-table">
          <thead>
            <tr>
              <th style={{ width: '40px' }}></th>
              <th>TASK TITLE</th>
              <th>PROJECT</th>
              <th>ASSIGNEE</th>
              <th>PRIORITY</th>
              <th>STATUS</th>
              <th>DUE DATE</th>
              <th style={{ width: '80px', textAlign: 'right' }}>ACTIONS</th>
            </tr>
          </thead>
          <tbody>
            {filteredTasks.length === 0 ? (
              <tr>
                <td colSpan="8" style={{ textAlign: 'center', padding: '48px 20px', color: 'var(--text-muted)' }}>
                  <div style={{ display: 'inline-flex', padding: '14px', borderRadius: '50%', background: 'var(--bg-subtle)', marginBottom: '10px' }}>
                    <ListTodo size={28} style={{ color: 'var(--text-muted)' }} />
                  </div>
                  <div style={{ fontWeight: 600, fontSize: '0.95rem' }}>No tasks match this filter</div>
                  <div style={{ fontSize: '0.85rem', marginBottom: '12px' }}>
                    Try adjusting your deadline or priority filters, or create a new task.
                  </div>
                  {hasActiveFilters && (
                    <button type="button" className="btn-secondary btn-sm" onClick={handleResetFilters}>
                      Reset Filters
                    </button>
                  )}
                </td>
              </tr>
            ) : (
              filteredTasks.map((task) => {
                const isDone = task.status === 'DONE';
                const overdue = isTaskOverdue(task);
                const priorityMeta = getPriorityMeta(task.priority);
                const deadlineLabel = getRelativeDeadlineLabel(task.dueDate, task.status);
                const historyCount = task.activityHistory?.length || 0;

                const statusClass =
                  task.status === 'TO DO'
                    ? 'status-planning'
                    : task.status === 'IN PROGRESS'
                    ? 'status-active'
                    : task.status === 'REVIEW'
                    ? 'status-review'
                    : 'status-completed';

                return (
                  <tr
                    key={task.id}
                    className={`${overdue ? 'task-row-overdue' : ''} ${isDone ? 'task-row-done' : ''}`}
                    style={{ cursor: 'pointer' }}
                    onClick={() => onTaskClick(task)}
                  >
                    <td onClick={(e) => e.stopPropagation()}>
                      <input
                        type="checkbox"
                        checked={isDone}
                        aria-label={`Mark ${task.title} as ${isDone ? 'incomplete' : 'complete'}`}
                        onChange={() => onToggleTaskComplete(task.id)}
                        style={{ cursor: 'pointer', width: '16px', height: '16px' }}
                      />
                    </td>
                    <td>
                      <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                        <span
                          style={{
                            fontWeight: 600,
                            color: isDone ? 'var(--text-muted)' : 'var(--text-main)',
                            textDecoration: isDone ? 'line-through' : 'none'
                          }}
                        >
                          {task.title}
                        </span>
                        {overdue && (
                          <span className="overdue-inline-badge">Overdue</span>
                        )}
                      </div>
                      <div style={{ display: 'flex', alignItems: 'center', gap: '10px', marginTop: '2px' }}>
                        <span
                          style={{
                            fontSize: '0.78rem',
                            color: 'var(--text-muted)',
                            display: '-webkit-box',
                            WebkitLineClamp: 1,
                            WebkitBoxOrient: 'vertical',
                            overflow: 'hidden'
                          }}
                        >
                          {task.description}
                        </span>
                        {historyCount > 0 && (
                          <span
                            className="task-history-chip"
                            title={`${historyCount} activity log ${historyCount === 1 ? 'entry' : 'entries'}`}
                          >
                            <History size={11} />
                            <span>{historyCount}</span>
                          </span>
                        )}
                      </div>
                    </td>
                    <td>
                      <span style={{ fontSize: '0.85rem', color: 'var(--text-muted)' }}>
                        {task.projectName}
                      </span>
                    </td>
                    <td>
                      <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                        <div
                          className="default-avatar-icon"
                          title={task.assigneeName}
                          style={{
                            width: '24px',
                            height: '24px',
                            borderRadius: '50%',
                            background: 'var(--primary-light)',
                            color: 'var(--primary)',
                            display: 'flex',
                            alignItems: 'center',
                            justifyContent: 'center',
                            fontSize: '0.72rem',
                            fontWeight: 700
                          }}
                        >
                          {task.assigneeName ? task.assigneeName.slice(0, 2).toUpperCase() : <User size={12} />}
                        </div>
                        <span style={{ fontSize: '0.85rem' }}>{task.assigneeName}</span>
                      </div>
                    </td>
                    <td>
                      <span className={`priority-tag ${priorityMeta.className}`} style={{ display: 'inline-flex', alignItems: 'center', gap: '5px' }}>
                        <span className={`priority-dot ${priorityMeta.dotClass}`} />
                        <span>{priorityMeta.badgeLabel}</span>
                      </span>
                    </td>
                    <td>
                      <span className={`status-pill ${statusClass}`}>
                        <span className="status-pill-dot" />
                        {task.status}
                      </span>
                    </td>
                    <td>
                      <div style={{ display: 'flex', flexDirection: 'column', gap: '2px' }}>
                        <span
                          className={`deadline-relative-tag ${
                            overdue || deadlineLabel === 'Due Today' ? 'urgent' : ''
                          }`}
                          style={{ width: 'fit-content' }}
                        >
                          {deadlineLabel}
                        </span>
                        <time
                          dateTime={task.dueDate}
                          style={{
                            fontSize: '0.74rem',
                            color: 'var(--text-subtle)',
                            display: 'inline-flex',
                            alignItems: 'center',
                            gap: '4px'
                          }}
                        >
                          <Calendar size={11} />
                          <span>{task.dueDate || 'Unscheduled'}</span>
                        </time>
                      </div>
                    </td>
                    <td onClick={(e) => e.stopPropagation()} style={{ textAlign: 'right' }}>
                      <button
                        type="button"
                        className="btn-secondary btn-sm"
                        style={{
                          color: 'var(--danger)',
                          borderColor: 'var(--border)',
                          padding: '4px 8px',
                          fontSize: '0.75rem',
                          display: 'inline-flex',
                          alignItems: 'center',
                          gap: '4px'
                        }}
                        onClick={() => onDeleteTask(task.id)}
                        title="Delete task"
                      >
                        <Trash2 size={13} />
                        <span>Delete</span>
                      </button>
                    </td>
                  </tr>
                );
              })
            )}
          </tbody>
        </table>
      </div>
    </section>
  );
}

export default TasksView;
