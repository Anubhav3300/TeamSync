import { createAsyncThunk, createSlice } from '@reduxjs/toolkit';
import { initialTasks } from '../data/mockData';
import { fetchTasksAsync } from '../services/taskApiService';
import { isTaskOverdue, isTaskUpcoming } from '../utils/dateUtils';
import {
  createActivityEntry,
  ensureTaskDefaults,
  normalizePriority
} from '../utils/taskUtils';

const loadSavedTasks = () => {
  try {
    const saved = localStorage.getItem('teamsync_global_tasks');
    if (saved) {
      const parsed = JSON.parse(saved);
      if (Array.isArray(parsed) && parsed.length > 0) {
        return parsed.map(ensureTaskDefaults);
      }
    }
  } catch {
    return initialTasks.map(ensureTaskDefaults);
  }
  return initialTasks.map(ensureTaskDefaults);
};

export const syncTasksFromServer = createAsyncThunk(
  'tasks/syncFromServer',
  async (_, { getState, rejectWithValue }) => {
    try {
      const currentItems = getState().tasks?.items || initialTasks;
      const synced = await fetchTasksAsync(currentItems);
      return synced;
    } catch (err) {
      return rejectWithValue(err.message || 'Failed to sync tasks.');
    }
  }
);

const initialState = {
  items: loadSavedTasks(),
  selectedTaskId: null,
  statusFilter: 'ALL',
  priorityFilter: 'ALL',
  syncStatus: 'idle',
  syncError: null,
  lastSyncedAt: null
};

const appendHistory = (task, entry) => {
  if (!Array.isArray(task.activityHistory)) {
    task.activityHistory = [];
  }
  task.activityHistory.unshift(entry);
};

const tasksSlice = createSlice({
  name: 'tasks',
  initialState,
  reducers: {
    addTask: (state, action) => {
      const { actor, ...rawTask } = action.payload;
      const normalized = ensureTaskDefaults({
        ...rawTask,
        priority: normalizePriority(rawTask.priority),
        activityHistory: [
          createActivityEntry(
            'created',
            `Created task "${rawTask.title}" (Priority: ${normalizePriority(rawTask.priority)}, Due: ${rawTask.dueDate || 'Unscheduled'})`,
            actor || rawTask.assigneeName || 'Workspace User'
          )
        ]
      });
      state.items.unshift(normalized);
    },
    updateTask: (state, action) => {
      const { actor, ...updates } = action.payload;
      const index = state.items.findIndex((t) => t.id === updates.id);
      if (index === -1) return;

      const prev = state.items[index];
      const nextPriority = updates.priority ? normalizePriority(updates.priority) : prev.priority;
      const nextStatus = updates.status || prev.status;

      const changes = [];
      if (updates.title && updates.title !== prev.title) {
        changes.push(`Title changed to "${updates.title}"`);
      }
      if (updates.status && updates.status !== prev.status) {
        changes.push(`Status: ${prev.status} -> ${updates.status}`);
      }
      if (updates.priority && nextPriority !== prev.priority) {
        changes.push(`Priority: ${prev.priority} -> ${nextPriority}`);
      }
      if (updates.dueDate !== undefined && updates.dueDate !== prev.dueDate) {
        changes.push(`Due date: ${prev.dueDate || 'None'} -> ${updates.dueDate || 'None'}`);
      }
      if (updates.assigneeName && updates.assigneeName !== prev.assigneeName) {
        changes.push(`Assigned to ${updates.assigneeName}`);
      }

      let actionType = 'updated';
      if (nextStatus === 'DONE' && prev.status !== 'DONE') {
        actionType = 'completed';
      } else if (prev.status === 'DONE' && nextStatus !== 'DONE') {
        actionType = 'reopened';
      }

      const historyEntry = createActivityEntry(
        actionType,
        changes.length > 0 ? changes.join(' • ') : 'Updated task details',
        actor || 'Workspace User'
      );

      const nextHistory = [historyEntry, ...(Array.isArray(prev.activityHistory) ? prev.activityHistory : [])];

      state.items[index] = {
        ...prev,
        ...updates,
        priority: nextPriority,
        completed: nextStatus === 'DONE',
        progress: nextStatus === 'DONE' ? 100 : prev.progress,
        activityHistory: nextHistory
      };
    },
    updateTaskStatus: (state, action) => {
      const { id, status, actor } = action.payload;
      const task = state.items.find((t) => t.id === id);
      if (!task || task.status === status) return;

      const prevStatus = task.status;
      task.status = status;
      if (status === 'DONE') {
        task.completed = true;
        task.progress = 100;
        appendHistory(
          task,
          createActivityEntry('completed', `Marked as DONE (from ${prevStatus})`, actor || 'Workspace User')
        );
      } else {
        task.completed = false;
        const actionType = prevStatus === 'DONE' ? 'reopened' : 'updated';
        appendHistory(
          task,
          createActivityEntry(
            actionType,
            `Status changed from ${prevStatus} to ${status}`,
            actor || 'Workspace User'
          )
        );
      }
    },
    toggleTaskComplete: (state, action) => {
      const payload = action.payload;
      const taskId = typeof payload === 'string' ? payload : payload?.id;
      const actor = typeof payload === 'object' ? payload?.actor : undefined;
      const task = state.items.find((t) => t.id === taskId);
      if (!task) return;

      const nextDone = task.status !== 'DONE';
      task.status = nextDone ? 'DONE' : 'IN PROGRESS';
      task.completed = nextDone;
      task.progress = nextDone ? 100 : Math.min(task.progress || 50, 75);

      appendHistory(
        task,
        createActivityEntry(
          nextDone ? 'completed' : 'reopened',
          nextDone ? 'Task marked as completed' : 'Task reopened to IN PROGRESS',
          actor || 'Workspace User'
        )
      );
    },
    deleteTask: (state, action) => {
      state.items = state.items.filter((t) => t.id !== action.payload);
      if (state.selectedTaskId === action.payload) {
        state.selectedTaskId = null;
      }
    },
    deleteTasksByProject: (state, action) => {
      state.items = state.items.filter((t) => t.projectId !== action.payload);
    },
    addSubtask: (state, action) => {
      const { taskId, subtask, actor } = action.payload;
      const task = state.items.find((t) => t.id === taskId);
      if (task) {
        if (!Array.isArray(task.subtasks)) task.subtasks = [];
        const normalizedSubtask = {
          id: subtask.id || `st-${Date.now()}`,
          text: subtask.text || subtask.title || 'Subtask',
          done: Boolean(subtask.done ?? subtask.completed)
        };
        task.subtasks.push(normalizedSubtask);
        appendHistory(
          task,
          createActivityEntry('updated', `Added checklist item "${normalizedSubtask.text}"`, actor || 'Workspace User')
        );
      }
    },
    toggleSubtask: (state, action) => {
      const { taskId, subtaskId, actor } = action.payload;
      const task = state.items.find((t) => t.id === taskId);
      if (task && Array.isArray(task.subtasks)) {
        const st = task.subtasks.find((s) => s.id === subtaskId);
        if (st) {
          const nextDone = !(st.done ?? st.completed);
          st.done = nextDone;
          st.completed = nextDone;
          const doneCount = task.subtasks.filter((s) => s.done ?? s.completed).length;
          task.progress = Math.round((doneCount / task.subtasks.length) * 100);
          appendHistory(
            task,
            createActivityEntry(
              'updated',
              `${nextDone ? 'Completed' : 'Unchecked'} subtask "${st.text || st.title}"`,
              actor || 'Workspace User'
            )
          );
          if (task.progress === 100 && task.status !== 'DONE') {
            task.status = 'DONE';
            task.completed = true;
            appendHistory(
              task,
              createActivityEntry('completed', 'All subtasks completed — task auto-completed', actor || 'Workspace User')
            );
          }
        }
      }
    },
    addComment: (state, action) => {
      const { taskId, comment } = action.payload;
      const task = state.items.find((t) => t.id === taskId);
      if (task) {
        if (!Array.isArray(task.comments)) task.comments = [];
        task.comments.push(comment);
        task.commentsCount = task.comments.length;
        appendHistory(
          task,
          createActivityEntry('updated', `Added a comment: "${comment.text.slice(0, 48)}${comment.text.length > 48 ? '...' : ''}"`, comment.author || 'Workspace User')
        );
      }
    },
    setSelectedTaskId: (state, action) => {
      state.selectedTaskId = action.payload;
    },
    resetTasks: (state) => {
      state.items = initialTasks.map(ensureTaskDefaults);
      state.selectedTaskId = null;
      state.syncStatus = 'idle';
      state.syncError = null;
    },
    clearTasks: (state) => {
      state.items = [];
      state.selectedTaskId = null;
    }
  },
  extraReducers: (builder) => {
    builder
      .addCase(syncTasksFromServer.pending, (state) => {
        state.syncStatus = 'loading';
        state.syncError = null;
      })
      .addCase(syncTasksFromServer.fulfilled, (state, action) => {
        state.syncStatus = 'succeeded';
        state.items = action.payload;
        state.lastSyncedAt = new Date().toISOString();
      })
      .addCase(syncTasksFromServer.rejected, (state, action) => {
        state.syncStatus = 'failed';
        state.syncError = action.payload || 'Sync failed';
      });
  }
});

export const {
  addTask,
  updateTask,
  updateTaskStatus,
  toggleTaskComplete,
  deleteTask,
  deleteTasksByProject,
  addSubtask,
  toggleSubtask,
  addComment,
  setSelectedTaskId,
  resetTasks,
  clearTasks
} = tasksSlice.actions;

// Selectors
export const selectAllTasks = (state) => state.tasks.items;
export const selectSelectedTaskId = (state) => state.tasks.selectedTaskId;
export const selectSelectedTask = (state) =>
  state.tasks.items.find((t) => t.id === state.tasks.selectedTaskId) || null;
export const selectPendingTasksCount = (state) =>
  state.tasks.items.filter((t) => t.status !== 'DONE').length;
export const selectCompletedTasksCount = (state) =>
  state.tasks.items.filter((t) => t.status === 'DONE').length;
export const selectOverdueTasks = (state) =>
  state.tasks.items.filter((t) => isTaskOverdue(t));
export const selectUpcomingTasks = (state) =>
  state.tasks.items.filter((t) => isTaskUpcoming(t, 7));
export const selectTasksSyncStatus = (state) => ({
  status: state.tasks.syncStatus,
  error: state.tasks.syncError,
  lastSyncedAt: state.tasks.lastSyncedAt
});

export default tasksSlice.reducer;
