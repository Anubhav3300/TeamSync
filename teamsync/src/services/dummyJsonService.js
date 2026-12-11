export const DUMMYJSON_TODOS_URL = 'https://dummyjson.com/todos?limit=8';
export const DUMMYJSON_USERS_URL =
  'https://dummyjson.com/users?limit=8&select=firstName,lastName,email,image';

/**
 * Fetches task templates for the New Task Library from DummyJSON.
 */
export async function fetchTaskLibraryFromDummyJson(signal) {
  const response = await fetch(DUMMYJSON_TODOS_URL, { signal });
  if (!response.ok) {
    throw new Error(`Unable to load Task Library (HTTP ${response.status}).`);
  }

  const payload = await response.json();
  const todos = Array.isArray(payload?.todos) ? payload.todos : [];

  return todos.map((item) => ({
    id: `djson-todo-${item.id}`,
    externalId: item.id,
    title: item.todo || 'Untitled Task',
    completed: Boolean(item.completed),
    status: item.completed ? 'DONE' : 'TO DO',
    priority: item.id % 3 === 0 ? 'HIGH' : item.id % 2 === 0 ? 'MED' : 'LOW'
  }));
}

/**
 * Fetches team members for the Existing Team Directory from DummyJSON.
 */
export async function fetchTeamDirectoryFromDummyJson(signal) {
  const response = await fetch(DUMMYJSON_USERS_URL, { signal });
  if (!response.ok) {
    throw new Error(`Unable to load Team Directory (HTTP ${response.status}).`);
  }

  const payload = await response.json();
  const users = Array.isArray(payload?.users) ? payload.users : [];

  const departments = ['Engineering', 'Product', 'Design', 'Quality Assurance'];
  const roles = ['Developer', 'Project Manager', 'UX Designer', 'QA Tester'];

  return users.map((u, idx) => {
    const first = String(u.firstName || '').trim();
    const last = String(u.lastName || '').trim();
    const fullName = `${first} ${last}`.trim() || 'Team Member';
    const initials = `${first[0] || ''}${last[0] || ''}`.toUpperCase() || 'TM';

    return {
      id: `djson-usr-${u.id}`,
      name: fullName,
      email: u.email || `${first.toLowerCase() || 'member'}@teamsync.io`,
      role: roles[idx % roles.length],
      department: departments[idx % departments.length],
      avatar: u.image || '',
      initials,
      activeTasks: 0,
      maxCapacity: 15,
      status: idx % 3 === 0 ? 'busy' : 'online',
      source: 'dummyjson'
    };
  });
}
