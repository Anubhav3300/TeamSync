import { describe, it, expect, vi, afterEach } from 'vitest';
import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import TaskLibraryModal from '../components/modals/TaskLibraryModal';
import TeamView from '../components/TeamView';
import teamReducer, { importTeamDirectoryFromApi } from '../store/teamSlice';
import {
  DUMMYJSON_TODOS_URL,
  DUMMYJSON_USERS_URL
} from '../services/dummyJsonService';

const sampleProjects = [
  { id: 'proj-1', name: 'Travel Booking Platform', category: 'Engineering' }
];

describe('DummyJSON New Task Library & Team Directory Integration', () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('loads Task Library from exact DummyJSON todos endpoint and imports a task', async () => {
    let resolveFetch;
    const fetchSpy = vi.spyOn(globalThis, 'fetch').mockImplementation(
      () =>
        new Promise((resolve) => {
          resolveFetch = resolve;
        })
    );

    const onImportTask = vi.fn();
    render(
      <TaskLibraryModal
        isOpen={true}
        onClose={vi.fn()}
        onImportTask={onImportTask}
        projects={sampleProjects}
        existingTasks={[]}
        currentUser={{ id: 'usr-1', name: 'Rohan Verma' }}
      />
    );

    expect(fetchSpy).toHaveBeenCalledWith(DUMMYJSON_TODOS_URL, expect.any(Object));
    expect(screen.getByText(/Loading task templates from DummyJSON/i)).toBeInTheDocument();

    resolveFetch({
      ok: true,
      json: async () => ({
        todos: [
          { id: 1, todo: 'Do something nice for someone you care about', completed: false, userId: 152 },
          { id: 2, todo: 'Memorize a poem', completed: true, userId: 13 }
        ]
      })
    });

    await waitFor(() => {
      expect(screen.getByText('Do something nice for someone you care about')).toBeInTheDocument();
    });

    fireEvent.click(screen.getAllByRole('button', { name: /Add Task/i })[0]);
    expect(onImportTask).toHaveBeenCalledTimes(1);
    expect(onImportTask.mock.calls[0][0].title).toBe('Do something nice for someone you care about');
  });

  it('displays an error banner and retry button when Task Library fetch fails', async () => {
    vi.spyOn(globalThis, 'fetch').mockResolvedValueOnce({
      ok: false,
      status: 503
    });

    render(
      <TaskLibraryModal
        isOpen={true}
        onClose={vi.fn()}
        onImportTask={vi.fn()}
        projects={sampleProjects}
      />
    );

    await waitFor(() => {
      expect(screen.getByRole('alert')).toHaveTextContent(/HTTP 503/i);
    });
    expect(screen.getByRole('button', { name: /Retry/i })).toBeInTheDocument();
  });

  it('syncs Team Directory from exact DummyJSON users endpoint without duplicating members', async () => {
    const fetchSpy = vi.spyOn(globalThis, 'fetch').mockResolvedValue({
      ok: true,
      json: async () => ({
        users: [
          {
            id: 1,
            firstName: 'Emily',
            lastName: 'Johnson',
            email: 'emily.johnson@x.dummyjson.com',
            image: 'https://dummyjson.com/icon/emilys/128'
          }
        ]
      })
    });

    let state = teamReducer(undefined, { type: '@@INIT' });
    const result = await importTeamDirectoryFromApi()(
      (action) => {
        state = teamReducer(state, action);
      },
      () => ({ team: state }),
      undefined
    );

    expect(fetchSpy).toHaveBeenCalledWith(DUMMYJSON_USERS_URL, { signal: undefined });
    expect(result.type).toBe('team/importDirectoryFromApi/fulfilled');
    expect(state.items.some((m) => m.email === 'emily.johnson@x.dummyjson.com')).toBe(true);

    const countAfterFirstSync = state.items.length;

    // Second sync should deduplicate the same DummyJSON user
    await importTeamDirectoryFromApi()(
      (action) => {
        state = teamReducer(state, action);
      },
      () => ({ team: state }),
      undefined
    );

    expect(state.items.length).toBe(countAfterFirstSync);
    expect(state.lastAddedCount).toBe(0);
  });

  it('renders Sync Directory button and error state in TeamView', () => {
    const onSyncTeamDirectory = vi.fn();
    render(
      <TeamView
        teamMembers={[]}
        tasks={[]}
        projects={sampleProjects}
        onSyncTeamDirectory={onSyncTeamDirectory}
        teamImportStatus={{ status: 'failed', error: 'Unable to load Team Directory (HTTP 500).' }}
      />
    );

    fireEvent.click(screen.getByRole('button', { name: /Sync Directory/i }));
    expect(onSyncTeamDirectory).toHaveBeenCalledTimes(1);
    expect(screen.getByRole('alert')).toHaveTextContent(/HTTP 500/i);
  });
});
