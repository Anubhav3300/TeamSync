import { Suspense, lazy, useState, useEffect, useMemo, useCallback } from 'react';
import { Outlet, useNavigate, useLocation, useParams } from 'react-router-dom';
import { useDispatch, useSelector } from 'react-redux';
import Sidebar from './components/Sidebar';
import TopNav from './components/TopNav';
import DashboardView from './components/DashboardView';
import TasksView from './components/TasksView';

import CreateProjectModal from './components/modals/CreateProjectModal';
import CreateTaskModal from './components/modals/CreateTaskModal';
import TaskDetailsModal from './components/modals/TaskDetailsModal';
import TaskLibraryModal from './components/modals/TaskLibraryModal';

import { useAuth } from './context/AuthContext';
import { useTheme } from './context/ThemeContext';
import { buildDeadlineReminderNotifications } from './utils/taskUtils';

// Lazy-loaded route views for production code splitting
const ProjectsView = lazy(() => import('./components/ProjectsView'));
const ProjectDetailsView = lazy(() => import('./components/ProjectDetailsView'));
const TeamView = lazy(() => import('./components/TeamView'));
const ReportsView = lazy(() => import('./components/ReportsView'));
const SettingsView = lazy(() => import('./components/SettingsView'));
const KanbanView = lazy(() => import('./components/KanbanView'));
const NotificationsView = lazy(() => import('./components/NotificationsView'));

// Redux Selectors & Actions
import {
  selectAllTasks,
  selectTasksSyncStatus,
  syncTasksFromServer,
  addTask,
  updateTask,
  updateTaskStatus,
  toggleTaskComplete,
  deleteTask,
  deleteTasksByProject,
  addSubtask,
  toggleSubtask,
  addComment,
  resetTasks,
  clearTasks
} from './store/tasksSlice';

import {
  selectAllProjects,
  addProject,
  updateProject,
  deleteProject,
  resetProjects,
  clearProjects
} from './store/projectsSlice';

import {
  selectAllTeamMembers,
  selectTeamImportStatus,
  importTeamDirectoryFromApi,
  addTeamMember,
  deleteTeamMember,
  setTeamMembers,
  resetTeam
} from './store/teamSlice';

import {
  selectAllNotifications,
  selectActiveDeadlineReminders,
  markAsRead,
  markAllAsRead,
  deleteNotification,
  dismissReminderNotification,
  syncDeadlineReminders,
  clearAllNotifications,
  resetNotifications
} from './store/notificationsSlice';

function DashboardLayout() {
  const dispatch = useDispatch();
  const navigate = useNavigate();
  const location = useLocation();
  const { projectId } = useParams();

  const { currentUser, updateUser, logout } = useAuth();
  const { theme, setTheme } = useTheme();

  // Redux state
  const tasks = useSelector(selectAllTasks);
  const projects = useSelector(selectAllProjects);
  const teamMembers = useSelector(selectAllTeamMembers);
  const teamImportStatus = useSelector(selectTeamImportStatus);
  const notifications = useSelector(selectAllNotifications);
  const activeReminders = useSelector(selectActiveDeadlineReminders);
  const syncStatus = useSelector(selectTasksSyncStatus);

  // Search & Modal UI states
  const [searchQuery, setSearchQuery] = useState('');
  const [tasksDeadlineFilter, setTasksDeadlineFilter] = useState('ALL');
  const [tasksProjectFilter, setTasksProjectFilter] = useState('ALL');
  const [isCreateProjectOpen, setIsCreateProjectOpen] = useState(false);
  const [isCreateTaskOpen, setIsCreateTaskOpen] = useState(false);
  const [isTaskLibraryOpen, setIsTaskLibraryOpen] = useState(false);
  const [createTaskDefaultStatus, setCreateTaskDefaultStatus] = useState('TO DO');
  const [createTaskDefaultDueDate, setCreateTaskDefaultDueDate] = useState('');
  const [selectedTaskId, setSelectedTaskId] = useState(null);
  const [toastMessage, setToastMessage] = useState(null);

  const selectedTaskDetails = useMemo(
    () => tasks.find((t) => t.id === selectedTaskId) || null,
    [tasks, selectedTaskId]
  );

  const showToast = useCallback((msg) => {
    setToastMessage(msg);
    setTimeout(() => setToastMessage(null), 3000);
  }, []);

  // Automatically sync deadline reminder notifications whenever tasks change
  useEffect(() => {
    const reminders = buildDeadlineReminderNotifications(tasks);
    dispatch(syncDeadlineReminders(reminders));
  }, [tasks, dispatch]);

  const handleOpenCreateTask = useCallback((status = 'TO DO', dueDate = '') => {
    setCreateTaskDefaultStatus(status || 'TO DO');
    setCreateTaskDefaultDueDate(dueDate || '');
    setIsCreateTaskOpen(true);
  }, []);

  const handleLoadSampleData = useCallback(() => {
    dispatch(resetProjects());
    dispatch(resetTasks());
    dispatch(resetTeam());
    dispatch(resetNotifications());
    if (currentUser?.isNewAccount) {
      updateUser({ isNewAccount: false });
    }
    showToast('Demo sample data and team loaded successfully.');
  }, [dispatch, currentUser, updateUser, showToast]);

  const handleClearAllProjects = useCallback(() => {
    dispatch(clearProjects());
    dispatch(clearTasks());
    dispatch(clearAllNotifications());
    setSelectedTaskId(null);

    const soloTeam = currentUser
      ? [
          {
            id: currentUser.id || 'usr-me',
            name: currentUser.name || 'Admin',
            email: currentUser.email || 'admin@teamsync.io',
            role: currentUser.role || 'Project Manager',
            avatar:
              currentUser.avatar ||
              `https://api.dicebear.com/7.x/initials/svg?seed=${encodeURIComponent(
                currentUser.name || 'Admin'
              )}`,
            initials:
              currentUser.initials ||
              (currentUser.name ? currentUser.name.slice(0, 2).toUpperCase() : 'ME'),
            department: currentUser.department || 'Product',
            activeTasks: 0,
            maxCapacity: 15,
            status: 'online'
          }
        ]
      : [];

    dispatch(setTeamMembers(soloTeam));
    showToast('Workspace & Team cleared. You now have a clean slate!');
  }, [dispatch, currentUser, showToast]);

  const handleAddProject = useCallback(
    (newProj) => {
      dispatch(addProject(newProj));

      const projectMemberNames = Array.isArray(newProj.members) ? [...newProj.members] : [];
      if (newProj.manager && !projectMemberNames.includes(newProj.manager)) {
        projectMemberNames.push(newProj.manager);
      }

      const membersToAdd = [];
      projectMemberNames.forEach((rawName) => {
        if (!rawName || typeof rawName !== 'string') return;
        const cleanName = rawName.trim();
        if (!cleanName) return;

        const alreadyExists = teamMembers.some(
          (tm) =>
            tm.id === cleanName ||
            tm.name.toLowerCase().trim() === cleanName.toLowerCase().trim()
        );

        if (!alreadyExists) {
          const alreadyStaged = membersToAdd.some(
            (st) => st.name.toLowerCase().trim() === cleanName.toLowerCase().trim()
          );

          if (!alreadyStaged) {
            const nameParts = cleanName.split(' ');
            const initials =
              nameParts
                .map((p) => p[0])
                .slice(0, 2)
                .join('')
                .toUpperCase() || 'TM';
            const emailPrefix = cleanName
              .toLowerCase()
              .replace(/[^a-z0-9]/g, '.')
              .replace(/\.+/g, '.');
            const isManager = cleanName.toLowerCase() === (newProj.manager || '').toLowerCase();

            let dept = 'Engineering';
            if (newProj.category?.toLowerCase().includes('design')) dept = 'Design';
            else if (
              newProj.category?.toLowerCase().includes('marketing') ||
              newProj.category?.toLowerCase().includes('growth')
            )
              dept = 'Marketing';
            else if (
              newProj.category?.toLowerCase().includes('data') ||
              newProj.category?.toLowerCase().includes('ai')
            )
              dept = 'Data & AI';
            else if (isManager) dept = 'Product';

            membersToAdd.push({
              id: 'usr-' + Date.now() + '-' + Math.random().toString(36).substring(2, 6),
              name: cleanName,
              email: `${emailPrefix || 'member'}@teamsync.io`,
              role: isManager ? 'Project Manager' : 'Developer',
              avatar: `https://api.dicebear.com/7.x/initials/svg?seed=${encodeURIComponent(cleanName)}`,
              initials,
              department: dept,
              activeTasks: 0,
              maxCapacity: 15,
              status: 'online'
            });
          }
        }
      });

      if (membersToAdd.length > 0) {
        membersToAdd.forEach((m) => dispatch(addTeamMember(m)));
        showToast(`Project created & ${membersToAdd.length} member(s) added to Team Directory!`);
      } else {
        showToast(`Project "${newProj.name}" created!`);
      }
    },
    [dispatch, teamMembers, showToast]
  );

  const handleDeleteProject = useCallback(
    (projectId) => {
      dispatch(deleteProject(projectId));
      dispatch(deleteTasksByProject(projectId));
      showToast('Project and linked tasks deleted.');
    },
    [dispatch, showToast]
  );

  // Task handlers passing actor for activity history
  const actorName = currentUser?.name || 'Workspace User';

  const handleAddTask = useCallback(
    (newTask) => {
      dispatch(addTask({ ...newTask, actor: actorName }));
      showToast(`Task "${newTask.title}" created successfully!`);
    },
    [dispatch, actorName, showToast]
  );

  const handleUpdateTaskStatus = useCallback(
    (taskId, newStatus) => {
      dispatch(updateTaskStatus({ id: taskId, status: newStatus, actor: actorName }));
    },
    [dispatch, actorName]
  );

  const handleToggleTaskComplete = useCallback(
    (taskId) => {
      dispatch(toggleTaskComplete({ id: taskId, actor: actorName }));
    },
    [dispatch, actorName]
  );

  const handleDeleteTask = useCallback(
    (taskId) => {
      dispatch(deleteTask(taskId));
      if (selectedTaskId === taskId) {
        setSelectedTaskId(null);
      }
      showToast('Task removed.');
    },
    [dispatch, selectedTaskId, showToast]
  );

  const handleUpdateTask = useCallback(
    (updatedTask) => {
      dispatch(updateTask({ ...updatedTask, actor: actorName }));
      showToast('Task updated.');
    },
    [dispatch, actorName, showToast]
  );

  const handleAddComment = useCallback(
    (taskId, comment) => {
      dispatch(addComment({ taskId, comment }));
    },
    [dispatch]
  );

  const handleToggleSubtask = useCallback(
    (taskId, subtaskId) => {
      dispatch(toggleSubtask({ taskId, subtaskId, actor: actorName }));
    },
    [dispatch, actorName]
  );

  const handleAddSubtask = useCallback(
    (taskId, title) => {
      const newSt = {
        id: 'st-' + Date.now(),
        text: title,
        done: false
      };
      dispatch(addSubtask({ taskId, subtask: newSt, actor: actorName }));
    },
    [dispatch, actorName]
  );

  const handleSyncTasks = useCallback(() => {
    dispatch(syncTasksFromServer())
      .unwrap()
      .then(() => showToast('Tasks synced cleanly.'))
      .catch((err) => showToast(`Sync failed: ${err}`));
  }, [dispatch, showToast]);

  const handleSyncTeamDirectory = useCallback(() => {
    dispatch(importTeamDirectoryFromApi())
      .unwrap()
      .then((members) => {
        showToast(`Synced ${members.length} team directory records from DummyJSON.`);
      })
      .catch((err) => {
        showToast(`Team sync failed: ${err}`);
      });
  }, [dispatch, showToast]);

  const handleAddTeamMember = useCallback(
    (newMember) => {
      dispatch(addTeamMember(newMember));
      showToast(`Invited ${newMember.name} to workspace!`);
    },
    [dispatch, showToast]
  );

  const handleDeleteTeamMember = useCallback(
    (memberId) => {
      if (currentUser && (memberId === currentUser.id || memberId === 'usr-me')) {
        showToast('Cannot remove workspace owner.');
        return;
      }
      dispatch(deleteTeamMember(memberId));
      showToast('Team member removed.');
    },
    [dispatch, currentUser, showToast]
  );

  const handleNotificationClick = useCallback(
    (notif) => {
      dispatch(markAsRead(notif.id));
      if (notif.taskId) {
        setSelectedTaskId(notif.taskId);
        navigate('/tasks');
      } else if (notif.type === 'assignment') {
        navigate('/tasks');
      } else if (notif.type === 'calendar') {
        navigate('/dashboard');
      } else if (notif.type === 'milestone') {
        navigate('/projects');
      }
    },
    [dispatch, navigate]
  );

  const handleNavigateToTasks = useCallback(
    (projId = null, deadlineScope = 'ALL') => {
      setTasksProjectFilter(projId || 'ALL');
      setTasksDeadlineFilter(deadlineScope || 'ALL');
      navigate('/tasks');
    },
    [navigate]
  );

  const currentPath = location.pathname.replace(/^\//, '') || 'dashboard';

  return (
    <div className="app-container">
      {toastMessage && (
        <div className="toast-banner" role="status">
          <span>✓</span>
          <span>{toastMessage}</span>
        </div>
      )}

      <Sidebar />

      <div className="main-wrapper">
        <TopNav searchQuery={searchQuery} setSearchQuery={setSearchQuery} />

        <Suspense
          fallback={
            <div className="page-content" style={{ color: 'var(--text-muted)', padding: '32px' }}>
              Loading view...
            </div>
          }
        >
          {currentPath === 'dashboard' && (
            <DashboardView
              currentUser={currentUser}
              projects={projects}
              tasks={tasks}
              teamMembers={teamMembers}
              activeReminders={activeReminders}
              onDismissReminder={(key) => dispatch(dismissReminderNotification(key))}
              onNavigateToProjects={() => navigate('/projects')}
              onNavigateToTasks={handleNavigateToTasks}
              onNavigateToKanban={() => navigate('/kanban')}
              onNavigateToTeam={() => navigate('/team')}
              onNavigateToNotifications={() => navigate('/notifications')}
              onTaskClick={(task) => setSelectedTaskId(task.id)}
              onToggleTaskComplete={handleToggleTaskComplete}
              onUpdateTaskStatus={handleUpdateTaskStatus}
              onOpenCreateProject={() => setIsCreateProjectOpen(true)}
              onOpenCreateTask={handleOpenCreateTask}
              onClearAllProjects={handleClearAllProjects}
              onLoadSampleData={handleLoadSampleData}
              onExportReport={() => navigate('/reports')}
            />
          )}

          {currentPath === 'projects' && !projectId && (
            <ProjectsView
              projects={projects}
              onOpenCreateProject={() => setIsCreateProjectOpen(true)}
              onSelectProject={(project) => {
                if (project?.id) {
                  navigate(`/projects/${project.id}`);
                }
              }}
              onDeleteProject={handleDeleteProject}
              onClearAllProjects={handleClearAllProjects}
              onLoadSampleData={handleLoadSampleData}
              teamMembers={teamMembers}
              searchQuery={searchQuery}
            />
          )}

          {projectId && location.pathname.startsWith('/projects/') && (
            <ProjectDetailsView
              projects={projects}
              tasks={tasks}
              projectId={projectId}
              onUpdateProject={(updates) => dispatch(updateProject(updates))}
              onOpenProjectTasks={(id) => handleNavigateToTasks(id, 'ALL')}
            />
          )}

          {currentPath === 'kanban' && (
            <KanbanView
              tasks={tasks}
              projects={projects}
              teamMembers={teamMembers}
              currentUser={currentUser}
              onOpenCreateTask={handleOpenCreateTask}
              onTaskClick={(task) => setSelectedTaskId(task.id)}
              onToggleTaskComplete={handleToggleTaskComplete}
              onUpdateTaskStatus={handleUpdateTaskStatus}
              onDeleteTask={handleDeleteTask}
              searchQuery={searchQuery}
              onSwitchToTableView={() => navigate('/tasks')}
            />
          )}

          {currentPath === 'tasks' && (
            <TasksView
              tasks={tasks}
              projects={projects}
              teamMembers={teamMembers}
              currentUser={currentUser}
              onOpenCreateTask={handleOpenCreateTask}
              onTaskClick={(task) => setSelectedTaskId(task.id)}
              onToggleTaskComplete={handleToggleTaskComplete}
              onUpdateTaskStatus={handleUpdateTaskStatus}
              onDeleteTask={handleDeleteTask}
              searchQuery={searchQuery}
              setSearchQuery={setSearchQuery}
              onSwitchToKanbanView={() => navigate('/kanban')}
              initialDeadlineFilter={tasksDeadlineFilter}
              onDeadlineFilterChange={setTasksDeadlineFilter}
              initialProjectFilter={tasksProjectFilter}
              onProjectFilterChange={setTasksProjectFilter}
              onOpenTaskLibrary={() => setIsTaskLibraryOpen(true)}
              onSyncTasks={handleSyncTasks}
              syncStatus={syncStatus}
            />
          )}

          {currentPath === 'team' && (
            <TeamView
              teamMembers={teamMembers}
              currentUser={currentUser}
              tasks={tasks}
              projects={projects}
              onAddTeamMember={handleAddTeamMember}
              onDeleteTeamMember={handleDeleteTeamMember}
              onOpenCreateTask={handleOpenCreateTask}
              onTaskClick={(task) => setSelectedTaskId(task.id)}
              onToggleTaskComplete={handleToggleTaskComplete}
              onUpdateTaskStatus={handleUpdateTaskStatus}
              onSyncTeamDirectory={handleSyncTeamDirectory}
              teamImportStatus={teamImportStatus}
              showToast={showToast}
            />
          )}

          {currentPath === 'notifications' && (
            <NotificationsView
              notifications={notifications}
              onMarkAsRead={(id) => dispatch(markAsRead(id))}
              onMarkAllAsRead={() => dispatch(markAllAsRead())}
              onDeleteNotification={(id) => dispatch(deleteNotification(id))}
              onClearAllNotifications={() => dispatch(clearAllNotifications())}
              onResetNotifications={() => dispatch(resetNotifications())}
              onNotificationClick={handleNotificationClick}
              showToast={showToast}
            />
          )}

          {currentPath === 'reports' && (
            <ReportsView
              projects={projects}
              tasks={tasks}
              teamMembers={teamMembers}
              onExportReport={() => showToast('Report exported successfully!')}
            />
          )}

          {currentPath === 'settings' && (
            <SettingsView
              currentUser={currentUser}
              setCurrentUser={updateUser}
              theme={theme}
              setTheme={setTheme}
              onLogout={logout}
              onClearAllProjects={handleClearAllProjects}
              onLoadSampleData={handleLoadSampleData}
            />
          )}
        </Suspense>

        <Outlet />
      </div>

      <CreateProjectModal
        isOpen={isCreateProjectOpen}
        onClose={() => setIsCreateProjectOpen(false)}
        onAddProject={handleAddProject}
        teamMembers={teamMembers}
      />

      <CreateTaskModal
        isOpen={isCreateTaskOpen}
        onClose={() => {
          setIsCreateTaskOpen(false);
          setCreateTaskDefaultDueDate('');
        }}
        onAddTask={handleAddTask}
        projects={projects}
        teamMembers={teamMembers}
        defaultStatus={createTaskDefaultStatus}
        defaultDueDate={createTaskDefaultDueDate}
      />

      <TaskDetailsModal
        task={selectedTaskDetails}
        isOpen={Boolean(selectedTaskDetails)}
        onClose={() => setSelectedTaskId(null)}
        onUpdateTask={handleUpdateTask}
        onUpdateStatus={handleUpdateTaskStatus}
        onAddComment={handleAddComment}
        onToggleSubtask={handleToggleSubtask}
        onAddSubtask={handleAddSubtask}
        onDeleteTask={handleDeleteTask}
        currentUser={currentUser}
        teamMembers={teamMembers}
      />

      <TaskLibraryModal
        isOpen={isTaskLibraryOpen}
        onClose={() => setIsTaskLibraryOpen(false)}
        onImportTask={handleAddTask}
        projects={projects}
        existingTasks={tasks}
        currentUser={currentUser}
      />
    </div>
  );
}

export default DashboardLayout;
