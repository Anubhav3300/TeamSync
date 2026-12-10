import {
  getDaysDifferenceFromToday,
  isTaskDueThisWeek,
  isTaskDueToday,
  isTaskOverdue,
  isTaskUpcoming
} from './dateUtils';

const PRIORITY_CONFIG = {
  HIGH: {
    key: 'HIGH',
    label: 'High',
    badgeLabel: 'HIGH',
    className: 'priority-high',
    dotClass: 'dot-high',
    weight: 3,
    color: '#EF4444'
  },
  MED: {
    key: 'MED',
    label: 'Medium',
    badgeLabel: 'MED',
    className: 'priority-med',
    dotClass: 'dot-med',
    weight: 2,
    color: '#F59E0B'
  },
  LOW: {
    key: 'LOW',
    label: 'Low',
    badgeLabel: 'LOW',
    className: 'priority-low',
    dotClass: 'dot-low',
    weight: 1,
    color: '#10B981'
  }
};

export const normalizePriority = (priority) => {
  const upper = String(priority || 'MED').toUpperCase().trim();
  if (upper === 'MEDIUM') return 'MED';
  if (PRIORITY_CONFIG[upper]) return upper;
  return 'MED';
};

export const getPriorityMeta = (priority) => {
  const normalized = normalizePriority(priority);
  return PRIORITY_CONFIG[normalized];
};

export const createActivityEntry = (action, detail, actor = 'Team Member', timestamp = new Date().toISOString()) => ({
  id: `act-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
  action, // 'created' | 'updated' | 'completed' | 'reopened'
  detail,
  actor,
  timestamp
});

export const ensureTaskDefaults = (task) => {
  if (!task) return task;
  const normalizedPriority = normalizePriority(task.priority);
  const hasHistory = Array.isArray(task.activityHistory) && task.activityHistory.length > 0;

  return {
    ...task,
    priority: normalizedPriority,
    activityHistory: hasHistory
      ? task.activityHistory
      : [
          createActivityEntry(
            'created',
            `Task "${task.title || 'Untitled'}" created`,
            task.assigneeName || 'Workspace Admin'
          ),
          ...(task.status === 'DONE'
            ? [
                createActivityEntry(
                  'completed',
                  'Marked as completed',
                  task.assigneeName || 'Workspace Admin'
                )
              ]
            : [])
        ]
  };
};

export const filterTasksByDeadlineScope = (tasks = [], scope = 'ALL', referenceDate = new Date()) => {
  if (!Array.isArray(tasks)) return [];
  if (scope === 'TODAY') return tasks.filter((t) => isTaskDueToday(t, referenceDate));
  if (scope === 'THIS_WEEK') return tasks.filter((t) => isTaskDueThisWeek(t, referenceDate));
  if (scope === 'OVERDUE') return tasks.filter((t) => isTaskOverdue(t, referenceDate));
  if (scope === 'UPCOMING') return tasks.filter((t) => isTaskUpcoming(t, 14, referenceDate));
  return tasks;
};

export const getDeadlineSummary = (tasks = [], referenceDate = new Date()) => {
  let overdue = 0;
  let dueToday = 0;
  let thisWeek = 0;
  let upcoming = 0;
  let highPriorityPending = 0;

  tasks.forEach((task) => {
    if (task.status === 'DONE') return;
    if (normalizePriority(task.priority) === 'HIGH') highPriorityPending += 1;
    if (isTaskOverdue(task, referenceDate)) overdue += 1;
    if (isTaskDueToday(task, referenceDate)) dueToday += 1;
    if (isTaskDueThisWeek(task, referenceDate)) thisWeek += 1;
    if (isTaskUpcoming(task, 14, referenceDate)) upcoming += 1;
  });

  return {
    total: tasks.length,
    overdue,
    dueToday,
    thisWeek,
    upcoming,
    highPriorityPending
  };
};

export const buildDeadlineReminderNotifications = (tasks = [], referenceDate = new Date()) => {
  const reminders = [];

  tasks.forEach((task) => {
    if (!task || task.status === 'DONE' || !task.dueDate) return;
    const diff = getDaysDifferenceFromToday(task.dueDate, referenceDate);
    if (diff === null) return;

    if (diff < 0) {
      const daysLate = Math.abs(diff);
      reminders.push({
        id: `rem-overdue-${task.id}`,
        taskId: task.id,
        reminderKey: `overdue-${task.id}-${task.dueDate}`,
        title: 'Overdue Task Alert',
        message: `"${task.title}" was due ${daysLate === 1 ? 'yesterday' : `${daysLate} days ago`}`,
        time: 'Overdue',
        read: false,
        type: 'calendar',
        severity: 'overdue',
        project: task.projectName || 'Task',
        dueDate: task.dueDate
      });
    } else if (diff === 0) {
      reminders.push({
        id: `rem-today-${task.id}`,
        taskId: task.id,
        reminderKey: `today-${task.id}-${task.dueDate}`,
        title: 'Due Today Reminder',
        message: `"${task.title}" is due today (${task.dueDate})`,
        time: 'Due Today',
        read: false,
        type: 'calendar',
        severity: 'today',
        project: task.projectName || 'Task',
        dueDate: task.dueDate
      });
    } else if (diff === 1) {
      reminders.push({
        id: `rem-soon-${task.id}`,
        taskId: task.id,
        reminderKey: `soon-${task.id}-${task.dueDate}`,
        title: 'Upcoming Deadline',
        message: `"${task.title}" is due tomorrow (${task.dueDate})`,
        time: 'Tomorrow',
        read: false,
        type: 'calendar',
        severity: 'upcoming',
        project: task.projectName || 'Task',
        dueDate: task.dueDate
      });
    }
  });

  return reminders;
};

export const validateTaskForm = ({ title, dueDate }) => {
  const errors = {};
  const trimmedTitle = String(title || '').trim();

  if (!trimmedTitle) {
    errors.title = 'Task title is required.';
  } else if (trimmedTitle.length < 3) {
    errors.title = 'Task title must be at least 3 characters.';
  }

  if (!dueDate) {
    errors.dueDate = 'Please select a due date.';
  } else if (!/^\d{4}-\d{2}-\d{2}$/.test(String(dueDate).slice(0, 10))) {
    errors.dueDate = 'Please enter a valid date.';
  }

  return {
    isValid: Object.keys(errors).length === 0,
    errors
  };
};
