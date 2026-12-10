/**
 * Pure date utilities for consistent local-timezone deadline calculations.
 */

const MS_PER_DAY = 1000 * 60 * 60 * 24;

export const formatDateKey = (date) => {
  if (!date) return '';
  const d = date instanceof Date ? date : new Date(date);
  if (Number.isNaN(d.getTime())) return '';
  const year = d.getFullYear();
  const month = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
};

export const getTodayKey = () => formatDateKey(new Date());

export const getRelativeDateKey = (offsetDays = 0) => {
  const date = new Date();
  date.setHours(0, 0, 0, 0);
  date.setDate(date.getDate() + offsetDays);
  return formatDateKey(date);
};

export const parseDateKey = (str) => {
  if (!str) return null;
  const clean = typeof str === 'string' ? str.slice(0, 10) : formatDateKey(str);
  const parts = clean.split('-');
  if (parts.length === 3) {
    const year = Number(parts[0]);
    const month = Number(parts[1]) - 1;
    const day = Number(parts[2]);
    const parsed = new Date(year, month, day);
    if (!Number.isNaN(parsed.getTime())) return parsed;
  }
  const fallback = new Date(str);
  return Number.isNaN(fallback.getTime()) ? null : fallback;
};

export const getDaysDifferenceFromToday = (dueDateStr, referenceDate = new Date()) => {
  const targetDate = parseDateKey(dueDateStr);
  if (!targetDate) return null;
  const todayMidnight = new Date(
    referenceDate.getFullYear(),
    referenceDate.getMonth(),
    referenceDate.getDate()
  );
  const targetMidnight = new Date(
    targetDate.getFullYear(),
    targetDate.getMonth(),
    targetDate.getDate()
  );
  return Math.round((targetMidnight - todayMidnight) / MS_PER_DAY);
};

export const isTaskOverdue = (task, referenceDate = new Date()) => {
  if (!task || !task.dueDate || task.status === 'DONE') return false;
  const diff = getDaysDifferenceFromToday(task.dueDate, referenceDate);
  return diff !== null && diff < 0;
};

export const isTaskDueToday = (task, referenceDate = new Date()) => {
  if (!task || !task.dueDate || task.status === 'DONE') return false;
  const diff = getDaysDifferenceFromToday(task.dueDate, referenceDate);
  return diff === 0;
};

export const isTaskDueThisWeek = (task, referenceDate = new Date()) => {
  if (!task || !task.dueDate || task.status === 'DONE') return false;
  const diff = getDaysDifferenceFromToday(task.dueDate, referenceDate);
  return diff !== null && diff >= 0 && diff <= 7;
};

export const isTaskUpcoming = (task, days = 14, referenceDate = new Date()) => {
  if (!task || !task.dueDate || task.status === 'DONE') return false;
  const diff = getDaysDifferenceFromToday(task.dueDate, referenceDate);
  return diff !== null && diff >= 0 && diff <= days;
};

export const getRelativeDeadlineLabel = (dueDateStr, status = '', referenceDate = new Date()) => {
  if (!dueDateStr) return 'No due date';
  if (status === 'DONE') return 'Completed';

  const diffDays = getDaysDifferenceFromToday(dueDateStr, referenceDate);
  if (diffDays === null) return dueDateStr;

  if (diffDays === 0) return 'Due Today';
  if (diffDays === 1) return 'Due Tomorrow';
  if (diffDays === -1) return 'Overdue (Yesterday)';
  if (diffDays < -1) return `Overdue (${Math.abs(diffDays)}d ago)`;
  if (diffDays <= 7) return `Due in ${diffDays}d`;

  const targetDate = parseDateKey(dueDateStr);
  return targetDate
    ? targetDate.toLocaleDateString('en-US', { month: 'short', day: 'numeric' })
    : dueDateStr;
};

export const formatActivityTimestamp = (isoTimestamp) => {
  if (!isoTimestamp) return 'Recently';
  const date = new Date(isoTimestamp);
  if (Number.isNaN(date.getTime())) return String(isoTimestamp);

  const diffMs = Date.now() - date.getTime();
  const diffMins = Math.floor(diffMs / 60000);
  if (diffMins < 1) return 'Just now';
  if (diffMins < 60) return `${diffMins}m ago`;

  const diffHours = Math.floor(diffMins / 60);
  if (diffHours < 24) return `${diffHours}h ago`;

  const diffDays = Math.floor(diffHours / 24);
  if (diffDays === 1) return 'Yesterday';
  if (diffDays < 7) return `${diffDays}d ago`;

  return date.toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
    hour: 'numeric',
    minute: '2-digit'
  });
};
