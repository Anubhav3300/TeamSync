import { useState } from 'react';
import { describe, it, expect, vi, afterEach } from 'vitest';
import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import { MemoryRouter, Routes, Route } from 'react-router-dom';
import { Provider } from 'react-redux';
import { configureStore } from '@reduxjs/toolkit';
import ProjectDetailsView from '../components/ProjectDetailsView';
import TasksView from '../components/TasksView';
import CreateTaskModal from '../components/modals/CreateTaskModal';
import tasksReducer, { addTask, toggleTaskComplete } from '../store/tasksSlice';
import projectsReducer from '../store/projectsSlice';
import { getRelativeDateKey } from '../utils/dateUtils';

const sampleProjects = [
  {
    id: 'proj-1',
    name: 'Travel Booking Platform',
    description: 'Booking engine redesign',
    status: 'Active',
    priority: 'High',
    progress: 68,
    manager: 'Rohan Verma',
    dueDate: getRelativeDateKey(10)
  }
];

const sampleTasks = [
  {
    id: 'tsk-1',
    title: 'Overdue Task',
    description: 'Needs immediate attention',
    projectId: 'proj-1',
    projectName: 'Travel Booking Platform',
    status: 'IN PROGRESS',
    priority: 'HIGH',
    assigneeName: 'David Kim',
    dueDate: getRelativeDateKey(-1)
  },
  {
    id: 'tsk-2',
    title: 'Upcoming Task',
    description: 'Scheduled next week',
    projectId: 'proj-1',
    projectName: 'Travel Booking Platform',
    status: 'TO DO',
    priority: 'MED',
    assigneeName: 'Elena Rostova',
    dueDate: getRelativeDateKey(3)
  }
];

describe('Dynamic Project Route & GitHub Integration', () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('auto-focuses the GitHub input via useRef and validates invalid repo inputs', () => {
    render(
      <MemoryRouter initialEntries={['/projects/proj-1']}>
        <Routes>
          <Route
            path="/projects/:projectId"
            element={<ProjectDetailsView projects={sampleProjects} tasks={sampleTasks} />}
          />
        </Routes>
      </MemoryRouter>
    );

    const repoInput = screen.getByLabelText(/GitHub repository/i);
    expect(document.activeElement).toBe(repoInput);
    expect(screen.getByText('Travel Booking Platform')).toBeInTheDocument();

    fireEvent.change(repoInput, { target: { value: 'invalid repo format' } });
    fireEvent.click(screen.getByRole('button', { name: /Sync Repository/i }));
    expect(screen.getByRole('alert')).toHaveTextContent(/owner\/repo/i);
  });

  it('handles GitHub API loading and success states cleanly', async () => {
    let resolveRepoFetch;
    const fetchSpy = vi.spyOn(globalThis, 'fetch').mockImplementation((url) => {
      if (String(url).includes('/commits')) {
        return Promise.resolve({
          ok: true,
          json: async () => [
            {
              sha: 'abcdef123456',
              commit: {
                message: 'feat: optimize scheduler',
                author: { name: 'Rohan Verma', date: new Date().toISOString() }
              },
              html_url: 'https://github.com/facebook/react/commit/abcdef1'
            }
          ]
        });
      }
      return new Promise((resolve) => {
        resolveRepoFetch = resolve;
      });
    });

    render(
      <MemoryRouter initialEntries={['/projects/proj-1']}>
        <Routes>
          <Route
            path="/projects/:projectId"
            element={<ProjectDetailsView projects={sampleProjects} tasks={sampleTasks} />}
          />
        </Routes>
      </MemoryRouter>
    );

    const repoInput = screen.getByLabelText(/GitHub repository/i);
    fireEvent.change(repoInput, { target: { value: 'facebook/react' } });
    fireEvent.click(screen.getByRole('button', { name: /Sync Repository/i }));

    expect(screen.getByText(/Fetching repository data from GitHub/i)).toBeInTheDocument();

    resolveRepoFetch({
      ok: true,
      json: async () => ({
        full_name: 'facebook/react',
        description: 'The library for web and native user interfaces.',
        stargazers_count: 230000,
        forks_count: 47000,
        open_issues_count: 950,
        language: 'JavaScript',
        html_url: 'https://github.com/facebook/react'
      })
    });

    await waitFor(() => {
      expect(screen.getByText('facebook/react')).toBeInTheDocument();
      expect(screen.getByText(/feat: optimize scheduler/i)).toBeInTheDocument();
    });
    expect(fetchSpy).toHaveBeenCalled();
  });

  it('displays an error state when GitHub API returns 404 or fails', async () => {
    vi.spyOn(globalThis, 'fetch').mockResolvedValueOnce({
      ok: false,
      status: 404
    });

    render(
      <MemoryRouter initialEntries={['/projects/proj-1']}>
        <Routes>
          <Route
            path="/projects/:projectId"
            element={<ProjectDetailsView projects={sampleProjects} tasks={sampleTasks} />}
          />
        </Routes>
      </MemoryRouter>
    );

    fireEvent.change(screen.getByLabelText(/GitHub repository/i), {
      target: { value: 'unknown/missing-repo' }
    });
    fireEvent.click(screen.getByRole('button', { name: /Sync Repository/i }));

    await waitFor(() => {
      expect(screen.getByRole('alert')).toHaveTextContent(
        /Repository "unknown\/missing-repo" was not found on GitHub/i
      );
    });
  });
});

describe('End-to-End Task Creation and Completion Workflow', () => {
  it('creates a new task and marks it completed via Redux state', () => {
    const store = configureStore({
      reducer: {
        tasks: tasksReducer,
        projects: projectsReducer
      }
    });

    function TaskFlowHarness() {
      const [tasks, setTasks] = useState(store.getState().tasks.items);
      const [isModalOpen, setIsModalOpen] = useState(false);

      const handleAdd = (newTask) => {
        store.dispatch(addTask({ ...newTask, actor: 'Rohan Verma' }));
        setTasks(store.getState().tasks.items);
      };

      const handleToggle = (taskId) => {
        store.dispatch(toggleTaskComplete({ id: taskId, actor: 'Rohan Verma' }));
        setTasks(store.getState().tasks.items);
      };

      return (
        <div>
          <TasksView
            tasks={tasks}
            projects={sampleProjects}
            onOpenCreateTask={() => setIsModalOpen(true)}
            onTaskClick={vi.fn()}
            onToggleTaskComplete={handleToggle}
            onDeleteTask={vi.fn()}
            onSwitchToKanbanView={vi.fn()}
          />
          <CreateTaskModal
            isOpen={isModalOpen}
            onClose={() => setIsModalOpen(false)}
            onAddTask={handleAdd}
            projects={sampleProjects}
          />
        </div>
      );
    }

    render(
      <Provider store={store}>
        <TaskFlowHarness />
      </Provider>
    );

    fireEvent.click(screen.getByRole('button', { name: /Create Task/i }));
    fireEvent.change(screen.getByLabelText(/Task Title/i), {
      target: { value: 'Connect GitHub Webhook' }
    });
    fireEvent.click(screen.getAllByRole('button', { name: /Create Task/i }).pop());

    expect(screen.getByText('Connect GitHub Webhook')).toBeInTheDocument();

    const checkbox = screen.getByRole('checkbox', {
      name: /Mark Connect GitHub Webhook as complete/i
    });
    fireEvent.click(checkbox);

    const updatedTask = store
      .getState()
      .tasks.items.find((t) => t.title === 'Connect GitHub Webhook');
    expect(updatedTask.status).toBe('DONE');
    expect(updatedTask.activityHistory[0].action).toBe('completed');
  });
});
