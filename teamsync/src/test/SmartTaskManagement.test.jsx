import { describe, it, expect, vi } from 'vitest';
import { render, screen, fireEvent } from '@testing-library/react';
import TasksView from '../components/TasksView';
import DashboardView from '../components/DashboardView';
import CreateTaskModal from '../components/modals/CreateTaskModal';
import TaskDetailsModal from '../components/modals/TaskDetailsModal';
import ReportsView from '../components/ReportsView';
import { getRelativeDateKey } from '../utils/dateUtils';

const mockProjects = [
  {
    id: 'proj-1',
    name: 'Travel Booking Platform',
    category: 'Engineering',
    status: 'Active',
    priority: 'High',
    progress: 70,
    manager: 'Rohan Verma',
    dueDate: getRelativeDateKey(5)
  }
];

const mockTasks = [
  {
    id: 'tsk-1',
    title: 'Fix OAuth Callback',
    description: 'Ensure PKCE verification passes',
    projectId: 'proj-1',
    projectName: 'Travel Booking Platform',
    status: 'IN PROGRESS',
    priority: 'HIGH',
    assigneeId: 'usr-1',
    assigneeName: 'Rohan Verma',
    dueDate: getRelativeDateKey(-2),
    subtasks: [],
    comments: [],
    activityHistory: [
      {
        id: 'act-1',
        action: 'created',
        detail: 'Task created by Rohan Verma',
        actor: 'Rohan Verma',
        timestamp: new Date().toISOString()
      }
    ]
  },
  {
    id: 'tsk-2',
    title: 'Prepare Release Notes',
    description: 'Draft public changelog',
    projectId: 'proj-1',
    projectName: 'Travel Booking Platform',
    status: 'TO DO',
    priority: 'MED',
    assigneeId: 'usr-1',
    assigneeName: 'Rohan Verma',
    dueDate: getRelativeDateKey(0),
    subtasks: [],
    comments: [],
    activityHistory: []
  },
  {
    id: 'tsk-3',
    title: 'Design Mobile Header',
    description: 'Update responsive padding',
    projectId: 'proj-1',
    projectName: 'Travel Booking Platform',
    status: 'TO DO',
    priority: 'LOW',
    assigneeId: 'usr-1',
    assigneeName: 'Rohan Verma',
    dueDate: getRelativeDateKey(3),
    subtasks: [],
    comments: [],
    activityHistory: []
  }
];

describe('Smart Task & Deadline Management UI', () => {
  it('renders TasksView with overdue identification and Today/This Week/Overdue filters', () => {
    render(
      <TasksView
        tasks={mockTasks}
        projects={mockProjects}
        onOpenCreateTask={vi.fn()}
        onTaskClick={vi.fn()}
        onToggleTaskComplete={vi.fn()}
        onDeleteTask={vi.fn()}
        onSwitchToKanbanView={vi.fn()}
      />
    );

    expect(screen.getByText('Fix OAuth Callback')).toBeInTheDocument();
    expect(screen.getAllByText('Overdue').length).toBeGreaterThan(0);

    fireEvent.click(screen.getByRole('tab', { name: /Today/i }));
    expect(screen.getByText('Prepare Release Notes')).toBeInTheDocument();
    expect(screen.queryByText('Fix OAuth Callback')).not.toBeInTheDocument();

    fireEvent.click(screen.getByRole('tab', { name: /Overdue/i }));
    expect(screen.getByText('Fix OAuth Callback')).toBeInTheDocument();
    expect(screen.queryByText('Prepare Release Notes')).not.toBeInTheDocument();

    fireEvent.click(screen.getByRole('tab', { name: /This Week/i }));
    expect(screen.getByText('Prepare Release Notes')).toBeInTheDocument();
    expect(screen.getByText('Design Mobile Header')).toBeInTheDocument();
  });

  it('validates controlled form inputs in CreateTaskModal', () => {
    const onAddTask = vi.fn();
    render(
      <CreateTaskModal
        isOpen={true}
        onClose={vi.fn()}
        onAddTask={onAddTask}
        projects={mockProjects}
      />
    );

    fireEvent.click(screen.getByRole('button', { name: /Create Task/i }));
    expect(screen.getByText('Task title is required.')).toBeInTheDocument();
    expect(onAddTask).not.toHaveBeenCalled();

    fireEvent.change(screen.getByLabelText(/Task Title/i), {
      target: { value: 'Verify Deadline Reminder Banner' }
    });
    fireEvent.click(screen.getByRole('button', { name: /Create Task/i }));
    expect(onAddTask).toHaveBeenCalledTimes(1);
  });

  it('displays task activity history timeline inside TaskDetailsModal', () => {
    render(
      <TaskDetailsModal
        task={mockTasks[0]}
        isOpen={true}
        onClose={vi.fn()}
        onUpdateTask={vi.fn()}
        onAddComment={vi.fn()}
        onToggleSubtask={vi.fn()}
        onAddSubtask={vi.fn()}
        onDeleteTask={vi.fn()}
      />
    );

    expect(screen.getByText(/Activity History \(1\)/i)).toBeInTheDocument();
    expect(screen.getByText('Task created by Rohan Verma')).toBeInTheDocument();

    fireEvent.click(screen.getByRole('tab', { name: /Comments/i }));
    expect(screen.getByPlaceholderText('Write a comment...')).toBeInTheDocument();
  });

  it('renders DashboardView with reminder banner and Upcoming Deadlines section', () => {
    render(
      <DashboardView
        currentUser={{ id: 'usr-1', name: 'Rohan Verma', systemRole: 'Admin' }}
        projects={mockProjects}
        tasks={mockTasks}
        activeReminders={[
          {
            id: 'rem-1',
            reminderKey: 'overdue-tsk-1',
            message: '"Fix OAuth Callback" was due 2 days ago'
          }
        ]}
        onDismissReminder={vi.fn()}
        onNavigateToProjects={vi.fn()}
        onNavigateToTasks={vi.fn()}
        onNavigateToKanban={vi.fn()}
        onNavigateToTeam={vi.fn()}
        onTaskClick={vi.fn()}
        onToggleTaskComplete={vi.fn()}
        onUpdateTaskStatus={vi.fn()}
        onOpenCreateProject={vi.fn()}
        onOpenCreateTask={vi.fn()}
        onLoadSampleData={vi.fn()}
        onExportReport={vi.fn()}
      />
    );

    expect(screen.getByText(/Deadline Reminder:/i)).toBeInTheDocument();
    expect(screen.getByRole('heading', { name: /Upcoming Deadlines/i })).toBeInTheDocument();
  });

  it('renders live Pie Chart and switches to Bar Graph in ReportsView', () => {
    render(<ReportsView projects={mockProjects} tasks={mockTasks} />);

    expect(screen.getByRole('img', { name: /Task status distribution pie chart/i })).toBeInTheDocument();
    expect(screen.getByText('Task Status Breakdown')).toBeInTheDocument();

    fireEvent.click(screen.getByRole('tab', { name: /Bar Graph/i }));
    expect(screen.getByRole('img', { name: /Deadline and priority bar graph/i })).toBeInTheDocument();
    expect(screen.getByText('Deadline & Priority Overview')).toBeInTheDocument();
  });
});
