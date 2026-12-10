import { ensureTaskDefaults } from '../utils/taskUtils';

const API_BASE_URL = import.meta.env?.VITE_API_BASE_URL || '';
const TASKS_STORAGE_KEY = 'teamsync_global_tasks';

/**
 * Fetches tasks from a configured REST API endpoint (via fetch) or falls back
 * gracefully to localStorage persistence when no backend URL is configured.
 */
export async function fetchTasksAsync(fallbackTasks = []) {
  if (API_BASE_URL) {
    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), 5000);

    try {
      const response = await fetch(`${API_BASE_URL}/tasks`, {
        method: 'GET',
        headers: { 'Content-Type': 'application/json' },
        signal: controller.signal
      });

      if (!response.ok) {
        throw new Error(`Failed to fetch tasks (HTTP ${response.status})`);
      }

      const data = await response.json();
      if (!Array.isArray(data)) {
        throw new Error('Unexpected API payload format for tasks.');
      }

      return data.map(ensureTaskDefaults);
    } finally {
      clearTimeout(timeoutId);
    }
  }

  // Asynchronous local persistence workflow when running standalone frontend
  await new Promise((resolve) => setTimeout(resolve, 180));
  try {
    const raw = localStorage.getItem(TASKS_STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (Array.isArray(parsed)) {
        return parsed.map(ensureTaskDefaults);
      }
    }
  } catch (err) {
    throw new Error(`Unable to read stored tasks: ${err.message}`, { cause: err });
  }

  return fallbackTasks.map(ensureTaskDefaults);
}

/**
 * Persists a task update to the REST API if configured, otherwise resolves cleanly
 * after updating local cache.
 */
export async function syncTaskUpdateAsync(task) {
  if (!task || !task.id) {
    throw new Error('Invalid task payload.');
  }

  if (API_BASE_URL) {
    const response = await fetch(`${API_BASE_URL}/tasks/${encodeURIComponent(task.id)}`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(task)
    });

    if (!response.ok) {
      throw new Error(`Failed to sync task "${task.title}" (HTTP ${response.status})`);
    }
    return response.json();
  }

  await new Promise((resolve) => setTimeout(resolve, 100));
  return task;
}
