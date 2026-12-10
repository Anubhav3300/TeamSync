import { createSlice } from '@reduxjs/toolkit';
import { initialNotifications } from '../data/mockData';

const DISMISSED_REMINDERS_KEY = 'teamsync_dismissed_reminders';

const loadDismissedReminders = () => {
  try {
    const raw = localStorage.getItem(DISMISSED_REMINDERS_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (Array.isArray(parsed)) return parsed;
    }
  } catch {
    return [];
  }
  return [];
};

const initialState = {
  items: initialNotifications,
  dismissedReminderKeys: loadDismissedReminders()
};

const notificationsSlice = createSlice({
  name: 'notifications',
  initialState,
  reducers: {
    markAsRead: (state, action) => {
      const notif = state.items.find((n) => n.id === action.payload);
      if (notif) notif.read = !notif.read;
    },
    markAllAsRead: (state) => {
      state.items.forEach((n) => {
        n.read = true;
      });
    },
    deleteNotification: (state, action) => {
      const target = state.items.find((n) => n.id === action.payload);
      if (target?.reminderKey && !state.dismissedReminderKeys.includes(target.reminderKey)) {
        state.dismissedReminderKeys.push(target.reminderKey);
      }
      state.items = state.items.filter((n) => n.id !== action.payload);
    },
    dismissReminderNotification: (state, action) => {
      const key = action.payload;
      if (key && !state.dismissedReminderKeys.includes(key)) {
        state.dismissedReminderKeys.push(key);
      }
      state.items = state.items.map((n) =>
        n.reminderKey === key ? { ...n, read: true } : n
      );
    },
    syncDeadlineReminders: (state, action) => {
      const incomingReminders = Array.isArray(action.payload) ? action.payload : [];
      const existingByKey = new Map();
      const staticItems = [];

      state.items.forEach((item) => {
        if (item.reminderKey) {
          existingByKey.set(item.reminderKey, item);
        } else {
          staticItems.push(item);
        }
      });

      const syncedReminders = incomingReminders
        .filter((rem) => !state.dismissedReminderKeys.includes(rem.reminderKey))
        .map((rem) => {
          const prev = existingByKey.get(rem.reminderKey);
          return prev ? { ...rem, read: prev.read } : rem;
        });

      state.items = [...syncedReminders, ...staticItems];
    },
    clearAllNotifications: (state) => {
      state.items.forEach((n) => {
        if (n.reminderKey && !state.dismissedReminderKeys.includes(n.reminderKey)) {
          state.dismissedReminderKeys.push(n.reminderKey);
        }
      });
      state.items = [];
    },
    resetNotifications: (state) => {
      state.items = initialNotifications;
      state.dismissedReminderKeys = [];
    }
  }
});

export const {
  markAsRead,
  markAllAsRead,
  deleteNotification,
  dismissReminderNotification,
  syncDeadlineReminders,
  clearAllNotifications,
  resetNotifications
} = notificationsSlice.actions;

export const selectAllNotifications = (state) => state.notifications.items;
export const selectUnreadNotificationsCount = (state) =>
  state.notifications.items.filter((n) => !n.read).length;
export const selectActiveDeadlineReminders = (state) =>
  state.notifications.items.filter((n) => Boolean(n.reminderKey) && !n.read);

export default notificationsSlice.reducer;
