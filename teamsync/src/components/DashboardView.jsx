import { useState, useMemo, useCallback } from 'react';
import {
  Target,
  Zap,
  Clock,
  FolderKanban,
  Check,
  CheckCircle2,
  Calendar,
  ListTodo,
  Plus,
  Sparkles,
  ArrowRight,
  Folder,
  BarChart2,
  CheckSquare,
  ChevronDown,
  ChevronUp,
  Kanban,
  FolderPlus,
  UserPlus,
  BellRing,
  AlertTriangle,
  X
} from 'lucide-react';
import DeadlineCalendar from './DeadlineCalendar';
import DeadlineScheduleModal from './modals/DeadlineScheduleModal';
import {
  getRelativeDeadlineLabel,
  isTaskOverdue,
  parseDateKey
} from '../utils/dateUtils';
import {
  filterTasksByDeadlineScope,
  getDeadlineSummary,
  getPriorityMeta
} from '../utils/taskUtils';

function DashboardView({
  currentUser,
  projects = [],
  tasks = [],
  activeReminders = [],
  onDismissReminder,
  onNavigateToProjects,
  onNavigateToTasks,
  onNavigateToKanban,
  onNavigateToTeam,
  onNavigateToNotifications,
  onTaskClick,
  onToggleTaskComplete,
  onUpdateTaskStatus,
  onOpenCreateProject,
  onOpenCreateTask,
  onLoadSampleData,
  onExportReport
}) {
  const [taskViewFilter, setTaskViewFilter] = useState('my-tasks');
  const [deadlineScope, setDeadlineScope] = useState('ALL');
  const [showCompleted, setShowCompleted] = useState(false);
  const [isDeadlineScheduleOpen, setIsDeadlineScheduleOpen] = useState(true);
  const [isFullCalendarModalOpen, setIsFullCalendarModalOpen] = useState(false);
  const [bannerDismissed, setBannerDismissed] = useState(false);

  const userName = currentUser?.name || 'User';
  const firstName = userName.split(' ')[0];
  const isCleanWorkspace = projects.length === 0;

  const myRelevantTasks = useMemo(() => {
    const userAssigned = tasks.filter((t) => {
      if (!currentUser) return false;
      const matchId = t.assigneeId === currentUser.id;
      const matchName =
        t.assigneeName &&
        currentUser.name &&
        t.assigneeName.toLowerCase().trim() === currentUser.name.toLowerCase().trim();
      return matchId || matchName;
    });

    if (userAssigned.length > 0) return userAssigned;

    return tasks.filter((t) => {
      const isManager = projects.some(
        (p) => p.manager === currentUser?.name && p.id === t.projectId
      );
      return isManager || currentUser?.systemRole === 'Admin';
    });
  }, [tasks, projects, currentUser]);

  const myPendingTasks = useMemo(
    () => myRelevantTasks.filter((t) => t.status !== 'DONE'),
    [myRelevantTasks]
  );
  const myCompletedTasks = useMemo(
    () => myRelevantTasks.filter((t) => t.status === 'DONE'),
    [myRelevantTasks]
  );
  const myInProgressTasks = useMemo(
    () => myRelevantTasks.filter((t) => t.status === 'IN PROGRESS'),
    [myRelevantTasks]
  );

  const allPendingTasks = useMemo(() => tasks.filter((t) => t.status !== 'DONE'), [tasks]);
  const allCompletedTasks = useMemo(() => tasks.filter((t) => t.status === 'DONE'), [tasks]);

  const deadlineSummary = useMemo(() => getDeadlineSummary(tasks), [tasks]);
  const activeProjectsCount = useMemo(
    () => projects.filter((p) => p.status !== 'Completed').length,
    [projects]
  );

  const baseTaskList = taskViewFilter === 'my-tasks' ? myPendingTasks : allPendingTasks;

  const currentTaskList = useMemo(
    () => filterTasksByDeadlineScope(baseTaskList, deadlineScope),
    [baseTaskList, deadlineScope]
  );

  const currentCompletedList =
    taskViewFilter === 'my-tasks' ? myCompletedTasks : allCompletedTasks;

  const totalMyTasks = myPendingTasks.length + myCompletedTasks.length;
  const myCompletionRate =
    totalMyTasks > 0 ? Math.round((myCompletedTasks.length / totalMyTasks) * 100) : 100;

  const upcomingDeadlinesList = useMemo(() => {
    return allPendingTasks
      .filter((t) => Boolean(t.dueDate))
      .slice()
      .sort((a, b) => (parseDateKey(a.dueDate) || 0) - (parseDateKey(b.dueDate) || 0))
      .slice(0, 4);
  }, [allPendingTasks]);

  const totalUpcomingDeadlines =
    allPendingTasks.filter((t) => t.dueDate).length +
    projects.filter((p) => p.dueDate && p.status !== 'Completed').length;

  const handleDismissBanner = useCallback(() => {
    setBannerDismissed(true);
    if (onDismissReminder && activeReminders[0]?.reminderKey) {
      onDismissReminder(activeReminders[0].reminderKey);
    }
  }, [activeReminders, onDismissReminder]);

  if (isCleanWorkspace) {
    return (
      <div className="page-content">
        <div className="onboarding-hero-card">
          <div className="onboarding-hero-badge" style={{ display: 'inline-flex', alignItems: 'center', gap: '6px' }}>
            <Sparkles size={14} />
            <span>Workspace Initialized</span>
          </div>
          <h1 className="onboarding-hero-title">Welcome to TeamSync, {firstName}!</h1>
          <p className="onboarding-hero-sub">
            Your fresh, uncluttered workspace is ready. You can start from scratch with your own projects,
            or load pre-configured sample data to explore all features instantly.
          </p>

          <div className="onboarding-hero-actions">
            <button className="btn-primary" onClick={onOpenCreateProject} style={{ display: 'inline-flex', alignItems: 'center', gap: '6px' }}>
              <Plus size={16} />
              <span>Create First Project</span>
            </button>
            <button className="btn-secondary" onClick={onLoadSampleData} style={{ display: 'inline-flex', alignItems: 'center', gap: '6px' }}>
              <Sparkles size={15} style={{ color: 'var(--primary)' }} />
              <span>Load Demo Sample Data</span>
            </button>
          </div>
        </div>

        <div className="onboarding-steps-grid">
          <div className="onboarding-step-card" onClick={onOpenCreateProject}>
            <div className="onboarding-step-icon" style={{ background: '#EFF6FF', color: '#2563EB' }}>
              <FolderPlus size={24} />
            </div>
            <div className="onboarding-step-number">STEP 1</div>
            <h3>Create a Project</h3>
            <p>Set project milestones, sprint categories, priority, and assign project leads.</p>
            <span className="onboarding-step-link" style={{ display: 'inline-flex', alignItems: 'center', gap: '4px' }}>
              <span>New Project</span>
              <ArrowRight size={13} />
            </span>
          </div>

          <div className="onboarding-step-card" onClick={() => onOpenCreateTask('TO DO')}>
            <div className="onboarding-step-icon" style={{ background: '#ECFDF5', color: '#059669' }}>
              <ListTodo size={24} />
            </div>
            <div className="onboarding-step-number">STEP 2</div>
            <h3>Add Your Key Tasks</h3>
            <p>Break down goals into actionable items across To Do, In Progress, Review, and Done.</p>
            <span className="onboarding-step-link" style={{ display: 'inline-flex', alignItems: 'center', gap: '4px' }}>
              <span>Add Task</span>
              <ArrowRight size={13} />
            </span>
          </div>

          <div className="onboarding-step-card" onClick={onNavigateToTeam}>
            <div className="onboarding-step-icon" style={{ background: '#FEF3C7', color: '#D97706' }}>
              <UserPlus size={24} />
            </div>
            <div className="onboarding-step-number">STEP 3</div>
            <h3>Invite Team Members</h3>
            <p>Assign tasks, balance workloads, and track departmental capacity across your team.</p>
            <span className="onboarding-step-link" style={{ display: 'inline-flex', alignItems: 'center', gap: '4px' }}>
              <span>Manage Team</span>
              <ArrowRight size={13} />
            </span>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="page-content">
      <div className="page-header">
        <div className="page-title-group">
          <h1>Welcome back, {firstName}</h1>
          <p>
            {myPendingTasks.length > 0
              ? `You have ${myPendingTasks.length} pending ${myPendingTasks.length === 1 ? 'task' : 'tasks'}${
                  deadlineSummary.overdue > 0 ? ` (${deadlineSummary.overdue} overdue)` : ''
                }.`
              : 'All caught up! No pending tasks assigned to you right now.'}
          </p>
        </div>

        <div className="page-header-actions">
          <button
            type="button"
            className="btn-secondary"
            onClick={() => onOpenCreateTask('TO DO')}
            style={{ display: 'inline-flex', alignItems: 'center', gap: '6px' }}
          >
            <Plus size={15} />
            <span>New Task</span>
          </button>
          <button
            type="button"
            className="btn-primary"
            onClick={onOpenCreateProject}
            style={{ display: 'inline-flex', alignItems: 'center', gap: '6px' }}
          >
            <Plus size={16} />
            <span>New Project</span>
          </button>
        </div>
      </div>

      {!bannerDismissed && activeReminders.length > 0 && (
        <aside
          className={`deadline-reminder-banner ${
            deadlineSummary.overdue > 0 ? 'is-overdue' : 'is-today'
          }`}
          aria-label="Deadline Reminders"
        >
          <div className="deadline-reminder-left">
            <span className="deadline-reminder-icon">
              <BellRing size={16} />
            </span>
            <div className="deadline-reminder-text">
              <strong>Deadline Reminder:</strong>{' '}
              <span>
                {activeReminders[0].message}
                {activeReminders.length > 1 ? ` (+${activeReminders.length - 1} more)` : ''}
              </span>
            </div>
          </div>

          <div className="deadline-reminder-actions">
            <button
              type="button"
              className="btn-secondary btn-sm"
              onClick={() =>
                onNavigateToTasks &&
                onNavigateToTasks(null, deadlineSummary.overdue > 0 ? 'OVERDUE' : 'TODAY')
              }
            >
              Review Tasks
            </button>
            {onNavigateToNotifications && (
              <button
                type="button"
                className="deadline-reminder-link"
                onClick={onNavigateToNotifications}
              >
                All Alerts
              </button>
            )}
            <button
              type="button"
              className="icon-clear-btn"
              onClick={handleDismissBanner}
              aria-label="Dismiss reminder"
              title="Dismiss reminder"
            >
              <X size={14} />
            </button>
          </div>
        </aside>
      )}

      <div className="stats-grid">
        <div className="stat-card" style={{ borderLeft: '4px solid var(--primary)' }}>
          <div className="stat-card-top">
            <div className="stat-icon-wrapper" style={{ background: '#EEF2FF', color: 'var(--primary)' }}>
              <Target size={20} strokeWidth={2.2} />
            </div>
            <span className="stat-badge positive">
              {deadlineSummary.dueToday > 0 ? `${deadlineSummary.dueToday} Today` : 'Focus'}
            </span>
          </div>
          <div>
            <div className="stat-label">Pending for You</div>
            <div className="stat-value">{myPendingTasks.length}</div>
          </div>
        </div>

        <div className="stat-card" style={{ borderLeft: '4px solid #3B82F6' }}>
          <div className="stat-card-top">
            <div className="stat-icon-wrapper" style={{ background: '#EFF6FF', color: '#3B82F6' }}>
              <Zap size={20} strokeWidth={2.2} />
            </div>
            <span className="stat-badge" style={{ background: '#EFF6FF', color: '#2563EB' }}>Active</span>
          </div>
          <div>
            <div className="stat-label">In Progress</div>
            <div className="stat-value">{myInProgressTasks.length}</div>
          </div>
        </div>

        <div
          className="stat-card"
          style={{
            borderLeft: `4px solid ${deadlineSummary.overdue > 0 ? 'var(--danger)' : '#F59E0B'}`,
            cursor: deadlineSummary.overdue > 0 ? 'pointer' : 'default'
          }}
          onClick={() => {
            if (deadlineSummary.overdue > 0 && onNavigateToTasks) {
              onNavigateToTasks(null, 'OVERDUE');
            }
          }}
        >
          <div className="stat-card-top">
            <div
              className="stat-icon-wrapper"
              style={{
                background: deadlineSummary.overdue > 0 ? 'var(--danger-light)' : '#FEF3C7',
                color: deadlineSummary.overdue > 0 ? 'var(--danger)' : '#D97706'
              }}
            >
              {deadlineSummary.overdue > 0 ? (
                <AlertTriangle size={20} strokeWidth={2.2} />
              ) : (
                <Clock size={20} strokeWidth={2.2} />
              )}
            </div>
            <span
              className="stat-badge"
              style={{
                background: deadlineSummary.overdue > 0 ? 'var(--danger-light)' : '#FEF3C7',
                color: deadlineSummary.overdue > 0 ? 'var(--danger)' : '#D97706'
              }}
            >
              {deadlineSummary.overdue > 0 ? `${deadlineSummary.overdue} Overdue` : 'Urgent'}
            </span>
          </div>
          <div>
            <div className="stat-label">High Priority</div>
            <div className="stat-value">{deadlineSummary.highPriorityPending}</div>
          </div>
        </div>

        <div className="stat-card" style={{ borderLeft: '4px solid #10B981' }}>
          <div className="stat-card-top">
            <div className="stat-icon-wrapper" style={{ background: '#ECFDF5', color: '#059669' }}>
              <FolderKanban size={20} strokeWidth={2.2} />
            </div>
            <span className="stat-badge" style={{ background: '#ECFDF5', color: '#059669' }}>Live</span>
          </div>
          <div>
            <div className="stat-label">Active Projects</div>
            <div className="stat-value">{activeProjectsCount}</div>
          </div>
        </div>
      </div>

      <div className="dashboard-content-grid">
        <div className="dashboard-main-col">
          <div className="card">
            <div className="card-header-row" style={{ flexWrap: 'wrap', gap: '12px' }}>
              <div>
                <h3 className="card-title" style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                  <ListTodo size={18} style={{ color: 'var(--primary)' }} />
                  <span>Recent Left Work</span>
                </h3>
                <p style={{ fontSize: '0.8rem', color: 'var(--text-muted)', marginTop: '2px' }}>
                  Tasks requiring completion or deadline attention
                </p>
              </div>

              <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap' }}>
                <div className="dashboard-task-filter-tabs">
                  {[
                    { id: 'ALL', label: 'All' },
                    { id: 'TODAY', label: 'Today' },
                    { id: 'THIS_WEEK', label: 'Week' },
                    { id: 'OVERDUE', label: 'Overdue' }
                  ].map((chip) => (
                    <button
                      key={chip.id}
                      type="button"
                      className={`dashboard-filter-tab-btn ${deadlineScope === chip.id ? 'active' : ''}`}
                      onClick={() => setDeadlineScope(chip.id)}
                    >
                      {chip.label}
                    </button>
                  ))}
                </div>

                <div className="dashboard-task-filter-tabs">
                  <button
                    type="button"
                    className={`dashboard-filter-tab-btn ${taskViewFilter === 'my-tasks' ? 'active' : ''}`}
                    onClick={() => setTaskViewFilter('my-tasks')}
                  >
                    You ({myPendingTasks.length})
                  </button>
                  <button
                    type="button"
                    className={`dashboard-filter-tab-btn ${taskViewFilter === 'all-tasks' ? 'active' : ''}`}
                    onClick={() => setTaskViewFilter('all-tasks')}
                  >
                    Team ({allPendingTasks.length})
                  </button>
                </div>
              </div>
            </div>

            {currentTaskList.length > 0 ? (
              <div className="recent-tasks-container">
                {currentTaskList.map((task) => {
                  const overdue = isTaskOverdue(task);
                  const priorityMeta = getPriorityMeta(task.priority);
                  const completedSubtasks =
                    task.subtasks?.filter((st) => st.done ?? st.completed).length || 0;
                  const totalSubtasks = task.subtasks?.length || 0;
                  const relDeadline = getRelativeDeadlineLabel(task.dueDate, task.status);

                  return (
                    <div
                      key={task.id}
                      className={`recent-task-row ${overdue ? 'is-overdue' : ''}`}
                    >
                      <button
                        type="button"
                        className="recent-task-check"
                        title="Mark as complete"
                        onClick={(e) => {
                          e.stopPropagation();
                          onToggleTaskComplete(task.id);
                        }}
                      >
                        <span className="check-mark">
                          <Check size={12} strokeWidth={3} />
                        </span>
                      </button>

                      <div
                        className="recent-task-main"
                        onClick={() => onTaskClick && onTaskClick(task)}
                      >
                        <div className="recent-task-title-row">
                          <h4 className="recent-task-title">{task.title}</h4>
                          <span
                            className={`priority-tag ${priorityMeta.className}`}
                            style={{ display: 'inline-flex', alignItems: 'center', gap: '4px' }}
                          >
                            <span className={`priority-dot ${priorityMeta.dotClass}`} />
                            <span>{priorityMeta.badgeLabel}</span>
                          </span>
                          {overdue && <span className="overdue-inline-badge">Overdue</span>}
                        </div>

                        <div className="recent-task-meta-row">
                          <span className="recent-task-project-pill" style={{ display: 'inline-flex', alignItems: 'center', gap: '4px' }}>
                            <Folder size={12} />
                            <span>{task.projectName}</span>
                          </span>

                          {totalSubtasks > 0 && (
                            <span className="recent-task-subtasks-pill" style={{ display: 'inline-flex', alignItems: 'center', gap: '4px' }}>
                              <CheckSquare size={12} />
                              <span>{completedSubtasks}/{totalSubtasks} subtasks</span>
                            </span>
                          )}

                          <span
                            className={`recent-task-due ${
                              overdue || priorityMeta.key === 'HIGH' ? 'urgent' : ''
                            }`}
                            style={{ display: 'inline-flex', alignItems: 'center', gap: '4px' }}
                          >
                            <Calendar size={12} />
                            <span>{relDeadline}</span>
                          </span>

                          {taskViewFilter === 'all-tasks' && task.assigneeName && (
                            <span className="recent-task-assignee-pill">
                              {task.assigneeName.split(' ')[0]}
                            </span>
                          )}
                        </div>
                      </div>

                      <div className="recent-task-actions">
                        <select
                          className="recent-task-status-select"
                          aria-label={`Change status for ${task.title}`}
                          value={task.status}
                          onChange={(e) => onUpdateTaskStatus(task.id, e.target.value)}
                          onClick={(e) => e.stopPropagation()}
                        >
                          <option value="TO DO">TO DO</option>
                          <option value="IN PROGRESS">IN PROGRESS</option>
                          <option value="REVIEW">REVIEW</option>
                          <option value="DONE">DONE</option>
                        </select>
                      </div>
                    </div>
                  );
                })}
              </div>
            ) : (
              <div className="recent-tasks-empty">
                <div style={{ display: 'inline-flex', padding: '14px', borderRadius: '50%', background: 'var(--primary-light)', color: 'var(--primary)', marginBottom: '12px' }}>
                  <CheckCircle2 size={32} />
                </div>
                <h4 style={{ fontWeight: 700, color: 'var(--text-main)' }}>
                  {deadlineScope !== 'ALL' ? 'No tasks in this deadline window' : "You're completely caught up!"}
                </h4>
                <p style={{ fontSize: '0.85rem', color: 'var(--text-muted)', marginBottom: '14px' }}>
                  {deadlineScope !== 'ALL'
                    ? 'Switch back to All or create a new task.'
                    : 'No pending work remaining in this queue.'}
                </p>
                <div style={{ display: 'flex', gap: '8px', justifyContent: 'center' }}>
                  {deadlineScope !== 'ALL' && (
                    <button
                      type="button"
                      className="btn-secondary btn-sm"
                      onClick={() => setDeadlineScope('ALL')}
                    >
                      Show All Pending
                    </button>
                  )}
                  <button
                    type="button"
                    className="btn-secondary btn-sm"
                    style={{ fontSize: '0.85rem', display: 'inline-flex', alignItems: 'center', gap: '6px' }}
                    onClick={() => onOpenCreateTask('TO DO')}
                  >
                    <Plus size={14} />
                    <span>Add a New Task</span>
                  </button>
                </div>
              </div>
            )}

            {currentCompletedList.length > 0 && (
              <div className="recent-completed-section">
                <button
                  type="button"
                  className="recent-completed-toggle-btn"
                  onClick={() => setShowCompleted(!showCompleted)}
                  style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}
                >
                  <span style={{ display: 'inline-flex', alignItems: 'center', gap: '6px' }}>
                    <CheckCircle2 size={15} style={{ color: 'var(--success)' }} />
                    <span>Recently Completed ({currentCompletedList.length})</span>
                  </span>
                  <span style={{ display: 'inline-flex', alignItems: 'center', gap: '4px', fontSize: '0.78rem' }}>
                    {showCompleted ? <ChevronUp size={14} /> : <ChevronDown size={14} />}
                    <span>{showCompleted ? 'Hide' : 'Show'}</span>
                  </span>
                </button>

                {showCompleted && (
                  <div className="recent-completed-list">
                    {currentCompletedList.map((task) => (
                      <div
                        key={task.id}
                        className="recent-completed-row"
                        onClick={() => onTaskClick && onTaskClick(task)}
                      >
                        <button
                          type="button"
                          className="recent-completed-check checked"
                          title="Reopen task"
                          onClick={(e) => {
                            e.stopPropagation();
                            onToggleTaskComplete(task.id);
                          }}
                        >
                          <Check size={11} strokeWidth={3} />
                        </button>
                        <div className="recent-completed-info">
                          <span className="recent-completed-title">{task.title}</span>
                          <span className="recent-completed-proj" style={{ display: 'inline-flex', alignItems: 'center', gap: '4px' }}>
                            <Folder size={11} />
                            <span>{task.projectName}</span>
                          </span>
                        </div>
                        <span className="status-pill status-completed">Done</span>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            )}
          </div>
        </div>

        <div className="dashboard-side-col">
          <div className="card">
            <div className="card-header-row">
              <div>
                <h3 className="card-title" style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                  <Clock size={16} style={{ color: 'var(--primary)' }} />
                  <span>Upcoming Deadlines</span>
                </h3>
                <p style={{ fontSize: '0.78rem', color: 'var(--text-muted)', marginTop: '2px' }}>
                  Nearest due & overdue deliverables
                </p>
              </div>
              <button
                type="button"
                className="card-action-link"
                onClick={() => onNavigateToTasks && onNavigateToTasks(null, 'UPCOMING')}
                style={{ display: 'inline-flex', alignItems: 'center', gap: '4px' }}
              >
                <span>See All</span>
                <ArrowRight size={13} />
              </button>
            </div>

            {upcomingDeadlinesList.length === 0 ? (
              <p style={{ fontSize: '0.82rem', color: 'var(--text-muted)', padding: '8px 0' }}>
                No upcoming task deadlines.
              </p>
            ) : (
              <div className="upcoming-deadlines-compact-list">
                {upcomingDeadlinesList.map((task) => {
                  const overdue = isTaskOverdue(task);
                  const priorityMeta = getPriorityMeta(task.priority);
                  const relLabel = getRelativeDeadlineLabel(task.dueDate, task.status);
                  return (
                    <div
                      key={task.id}
                      className={`upcoming-deadline-row ${overdue ? 'is-overdue' : ''}`}
                      onClick={() => onTaskClick && onTaskClick(task)}
                    >
                      <div className="upcoming-deadline-left">
                        <span className={`priority-dot ${priorityMeta.dotClass}`} title={`${priorityMeta.label} priority`} />
                        <div className="upcoming-deadline-info">
                          <div className="upcoming-deadline-title">{task.title}</div>
                          <div className="upcoming-deadline-sub">{task.projectName}</div>
                        </div>
                      </div>
                      <span
                        className={`deadline-relative-tag ${
                          overdue || relLabel === 'Due Today' ? 'urgent' : ''
                        }`}
                      >
                        {relLabel}
                      </span>
                    </div>
                  );
                })}
              </div>
            )}
          </div>

          <div className="card">
            <div className="card-header-row">
              <div>
                <h3 className="card-title">Active Projects</h3>
                <p style={{ fontSize: '0.78rem', color: 'var(--text-muted)', marginTop: '2px' }}>
                  Ongoing initiatives & progress
                </p>
              </div>
              <button
                type="button"
                className="card-action-link"
                onClick={onNavigateToProjects}
                style={{ display: 'inline-flex', alignItems: 'center', gap: '4px' }}
              >
                <span>View All</span>
                <ArrowRight size={13} />
              </button>
            </div>

            <div className="compact-projects-list">
              {projects.slice(0, 3).map((project) => (
                <div
                  key={project.id}
                  className="compact-project-card"
                  onClick={() => onNavigateToTasks && onNavigateToTasks(project.id)}
                >
                  <div className="compact-project-top">
                    <div className="compact-project-icon" style={{ display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                      <Folder size={16} style={{ color: 'var(--primary)' }} />
                    </div>
                    <div className="compact-project-title-box">
                      <div className="compact-project-name">{project.name}</div>
                      <div className="compact-project-cat">{project.category}</div>
                    </div>
                    <ArrowRight size={14} className="compact-project-arrow" />
                  </div>

                  <div className="compact-project-progress-wrap">
                    <div className="progress-track" style={{ height: '6px' }}>
                      <div
                        className="progress-fill"
                        style={{
                          width: `${project.progress}%`,
                          background:
                            project.progress > 80
                              ? 'var(--success)'
                              : project.progress < 40
                              ? 'var(--warning)'
                              : 'var(--primary)'
                        }}
                      />
                    </div>
                    <div className="compact-project-progress-meta">
                      <span>{project.progress}% complete</span>
                      <span>
                        Due {new Date(project.dueDate).toLocaleDateString('en-US', { month: 'short', day: 'numeric' })}
                      </span>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>

          <div className="card">
            <div className="card-header-row">
              <h3 className="card-title">Personal Progress</h3>
              <span style={{ fontSize: '0.8rem', fontWeight: 700, color: 'var(--primary)' }}>
                {myCompletionRate}% Done
              </span>
            </div>

            <div className="progress-track" style={{ height: '8px', marginBottom: '14px' }}>
              <div
                className="progress-fill"
                style={{ width: `${myCompletionRate}%`, background: 'var(--primary)' }}
              />
            </div>

            <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
              <button
                type="button"
                className="btn-secondary"
                style={{ width: '100%', justifyContent: 'flex-start', padding: '10px 14px', fontSize: '0.88rem', display: 'flex', alignItems: 'center', gap: '8px' }}
                onClick={() => onNavigateToTasks && onNavigateToTasks()}
              >
                <ListTodo size={16} style={{ color: 'var(--primary)' }} />
                <span>Open Task Manager</span>
              </button>
              <button
                type="button"
                className="btn-secondary"
                style={{ width: '100%', justifyContent: 'flex-start', padding: '10px 14px', fontSize: '0.88rem', display: 'flex', alignItems: 'center', gap: '8px' }}
                onClick={() => onNavigateToKanban && onNavigateToKanban()}
              >
                <Kanban size={16} style={{ color: 'var(--primary)' }} />
                <span>Open Kanban Board</span>
              </button>
              <button
                type="button"
                className="btn-secondary"
                style={{ width: '100%', justifyContent: 'flex-start', padding: '10px 14px', fontSize: '0.88rem', display: 'flex', alignItems: 'center', gap: '8px' }}
                onClick={onExportReport}
              >
                <BarChart2 size={16} style={{ color: 'var(--primary)' }} />
                <span>Generate Productivity Report</span>
              </button>

              <button
                type="button"
                id="view-deadline-schedule-btn"
                className={`btn-secondary ${isDeadlineScheduleOpen ? 'active' : ''}`}
                style={{
                  width: '100%',
                  justifyContent: 'space-between',
                  padding: '10px 14px',
                  fontSize: '0.88rem',
                  display: 'flex',
                  alignItems: 'center',
                  cursor: 'pointer',
                  borderColor: isDeadlineScheduleOpen ? 'var(--primary)' : undefined,
                  backgroundColor: isDeadlineScheduleOpen ? 'var(--primary-light)' : undefined,
                  color: isDeadlineScheduleOpen ? 'var(--primary)' : undefined
                }}
                onClick={() => setIsDeadlineScheduleOpen(!isDeadlineScheduleOpen)}
              >
                <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                  <Calendar size={16} style={{ color: 'var(--primary)' }} />
                  <span style={{ fontWeight: 600 }}>View Deadline Schedule</span>
                </div>
                <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                  <span
                    style={{
                      fontSize: '0.72rem',
                      fontWeight: 700,
                      padding: '2px 7px',
                      borderRadius: '10px',
                      background: 'var(--primary)',
                      color: '#FFFFFF'
                    }}
                  >
                    {totalUpcomingDeadlines} Due
                  </span>
                  {isDeadlineScheduleOpen ? <ChevronUp size={14} /> : <ChevronDown size={14} />}
                </div>
              </button>

              {isDeadlineScheduleOpen && (
                <div className="personal-progress-calendar-wrapper">
                  <DeadlineCalendar
                    tasks={tasks}
                    projects={projects}
                    currentUser={currentUser}
                    onTaskClick={onTaskClick}
                    onNavigateToTasks={onNavigateToTasks}
                    onOpenCreateTask={onOpenCreateTask}
                    onOpenFullModal={() => setIsFullCalendarModalOpen(true)}
                  />
                </div>
              )}
            </div>
          </div>
        </div>
      </div>

      <DeadlineScheduleModal
        isOpen={isFullCalendarModalOpen}
        onClose={() => setIsFullCalendarModalOpen(false)}
        tasks={tasks}
        projects={projects}
        currentUser={currentUser}
        onTaskClick={onTaskClick}
        onNavigateToTasks={onNavigateToTasks}
        onOpenCreateTask={onOpenCreateTask}
        onToggleTaskComplete={onToggleTaskComplete}
      />
    </div>
  );
}

export default DashboardView;
