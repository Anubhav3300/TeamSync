import { describe, it, expect } from 'vitest';
import {
  getRelativeDateKey,
  getRelativeDeadlineLabel,
  isTaskDueThisWeek,
  isTaskDueToday,
  isTaskOverdue
} from '../utils/dateUtils';
import {
  buildDeadlineReminderNotifications,
  filterTasksByDeadlineScope,
  getDeadlineSummary,
  normalizePriority,
  validateTaskForm
} from '../utils/taskUtils';
import tasksReducer, {
  addTask,
  toggleSubtask,
  toggleTaskComplete,
  updateTask
} from '../store/tasksSlice';
import notificationsReducer, {
  dismissReminderNotification,
  syncDeadlineReminders
} from '../store/notificationsSlice';

describe('Date and Task Utility Logic', () => {
  const sampleTasks = [
    { id: '1', title: 'Overdue Item', status: 'IN PROGRESS', priority: 'HIGH', dueDate: getRelativeDateKey(-2) },
    { id: '2', title: 'Today Item', status: 'TO DO', priority: 'MED', dueDate: getRelativeDateKey(0) },
    { id: '3', title: 'This Week Item', status: 'TO DO', priority: 'LOW', dueDate: getRelativeDateKey(4) },
    { id: '4', title: 'Done Past Item', status: 'DONE', priority: 'HIGH', dueDate: getRelativeDateKey(-3) }
  ];

  it('identifies overdue, today, and this-week tasks accurately', () => {
    expect(isTaskOverdue(sampleTasks[0])).toBe(true);
    expect(isTaskOverdue(sampleTasks[3])).toBe(false); // DONE tasks are never overdue
    expect(isTaskDueToday(sampleTasks[1])).toBe(true);
    expect(isTaskDueThisWeek(sampleTasks[2])).toBe(true);
    expect(getRelativeDeadlineLabel(sampleTasks[0].dueDate, sampleTasks[0].status)).toBe('Overdue (2d ago)');
    expect(getRelativeDeadlineLabel(sampleTasks[1].dueDate, sampleTasks[1].status)).toBe('Due Today');
  });

  it('filters tasks by deadline scope and calculates summary counts', () => {
    expect(filterTasksByDeadlineScope(sampleTasks, 'OVERDUE').map((t) => t.id)).toEqual(['1']);
    expect(filterTasksByDeadlineScope(sampleTasks, 'TODAY').map((t) => t.id)).toEqual(['2']);
    expect(filterTasksByDeadlineScope(sampleTasks, 'THIS_WEEK').map((t) => t.id)).toEqual(['2', '3']);

    const summary = getDeadlineSummary(sampleTasks);
    expect(summary.overdue).toBe(1);
    expect(summary.dueToday).toBe(1);
    expect(summary.thisWeek).toBe(2);
    expect(summary.highPriorityPending).toBe(1);
  });

  it('normalizes priorities and validates controlled task form inputs', () => {
    expect(normalizePriority('MEDIUM')).toBe('MED');
    expect(normalizePriority('high')).toBe('HIGH');

    const invalid = validateTaskForm({ title: 'Hi', dueDate: '' });
    expect(invalid.isValid).toBe(false);
    expect(invalid.errors.title).toBeDefined();
    expect(invalid.errors.dueDate).toBeDefined();

    const valid = validateTaskForm({ title: 'Ship Feature', dueDate: getRelativeDateKey(1) });
    expect(valid.isValid).toBe(true);
  });
});

describe('Redux Tasks Activity History & Deadline Reminders', () => {
  it('records created, updated, and completed entries in activityHistory', () => {
    let state = tasksReducer(undefined, { type: '@@INIT' });

    state = tasksReducer(
      state,
      addTask({
        id: 'tsk-test-1',
        title: 'Audit Security Headers',
        status: 'TO DO',
        priority: 'HIGH',
        dueDate: getRelativeDateKey(1),
        actor: 'Rohan Verma',
        subtasks: [{ id: 'st-1', text: 'Check CSP', done: false }]
      })
    );

    let task = state.items.find((t) => t.id === 'tsk-test-1');
    expect(task.activityHistory).toHaveLength(1);
    expect(task.activityHistory[0].action).toBe('created');

    state = tasksReducer(
      state,
      updateTask({ id: 'tsk-test-1', priority: 'MED', actor: 'David Kim' })
    );
    task = state.items.find((t) => t.id === 'tsk-test-1');
    expect(task.activityHistory[0].action).toBe('updated');
    expect(task.activityHistory[0].detail).toContain('Priority: HIGH -> MED');

    state = tasksReducer(
      state,
      toggleTaskComplete({ id: 'tsk-test-1', actor: 'David Kim' })
    );
    task = state.items.find((t) => t.id === 'tsk-test-1');
    expect(task.status).toBe('DONE');
    expect(task.activityHistory[0].action).toBe('completed');

    state = tasksReducer(
      state,
      toggleSubtask({ taskId: 'tsk-test-1', subtaskId: 'st-1', actor: 'David Kim' })
    );
    task = state.items.find((t) => t.id === 'tsk-test-1');
    expect(task.subtasks[0].done).toBe(true);
  });

  it('syncs deadline reminders without duplicating dismissed alerts', () => {
    const tasks = [
      { id: 't-1', title: 'Overdue API Spec', status: 'TO DO', dueDate: getRelativeDateKey(-1), projectName: 'Core' }
    ];
    const reminders = buildDeadlineReminderNotifications(tasks);
    expect(reminders).toHaveLength(1);

    let notifState = notificationsReducer(undefined, syncDeadlineReminders(reminders));
    expect(notifState.items.some((n) => n.reminderKey === reminders[0].reminderKey)).toBe(true);

    notifState = notificationsReducer(notifState, dismissReminderNotification(reminders[0].reminderKey));
    notifState = notificationsReducer(notifState, syncDeadlineReminders(reminders));
    expect(notifState.items.some((n) => n.reminderKey === reminders[0].reminderKey)).toBe(false);
  });
});
