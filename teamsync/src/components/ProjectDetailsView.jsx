import { useState, useEffect, useRef, useCallback, useMemo } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import {
  ArrowLeft,
  GitBranch,
  Star,
  GitFork,
  AlertCircle,
  ExternalLink,
  RefreshCw,
  CheckCircle2,
  Clock,
  FolderKanban,
  ListTodo,
  Loader2,
  Link2Off
} from 'lucide-react';
import { fetchGitHubProjectData, parseGitHubRepoInput } from '../services/githubService';
import { getDeadlineSummary } from '../utils/taskUtils';
import { formatActivityTimestamp } from '../utils/dateUtils';

function ProjectDetailsView({
  projects = [],
  tasks = [],
  projectId: propProjectId,
  onUpdateProject,
  onOpenProjectTasks
}) {
  const params = useParams();
  const navigate = useNavigate();
  const activeProjectId = propProjectId || params.projectId;

  const project = useMemo(
    () => projects.find((p) => p.id === activeProjectId) || null,
    [projects, activeProjectId]
  );

  const [repoInput, setRepoInput] = useState(project?.githubRepo || '');
  const [validationError, setValidationError] = useState('');
  const [apiState, setApiState] = useState(() => ({
    status: project?.githubRepo ? 'loading' : 'idle', // 'idle' | 'loading' | 'succeeded' | 'failed'
    data: null,
    error: null
  }));

  const repoInputRef = useRef(null);
  const abortControllerRef = useRef(null);

  // Automatically focus the GitHub repository input when the integration page opens
  useEffect(() => {
    repoInputRef.current?.focus();
    return () => {
      abortControllerRef.current?.abort();
    };
  }, [activeProjectId]);

  const projectMetrics = useMemo(() => {
    const projectTasks = tasks.filter((t) => t.projectId === activeProjectId);
    const summary = getDeadlineSummary(projectTasks);
    const completed = projectTasks.filter((t) => t.status === 'DONE').length;
    return {
      total: projectTasks.length,
      completed,
      overdue: summary.overdue,
      upcoming: summary.upcoming,
      dueToday: summary.dueToday
    };
  }, [tasks, activeProjectId]);

  const handleFetchRepository = useCallback(
    async (targetRepo = repoInput) => {
      const parsed = parseGitHubRepoInput(targetRepo);
      if (!parsed.valid) {
        setValidationError(parsed.error);
        repoInputRef.current?.focus();
        return;
      }

      setValidationError('');
      abortControllerRef.current?.abort();
      const controller = new AbortController();
      abortControllerRef.current = controller;

      setApiState({ status: 'loading', data: null, error: null });

      try {
        const data = await fetchGitHubProjectData(parsed.fullName, controller.signal);
        setApiState({ status: 'succeeded', data, error: null });
        if (project && onUpdateProject && project.githubRepo !== data.fullName) {
          onUpdateProject({ id: project.id, githubRepo: data.fullName });
        }
      } catch (err) {
        if (err.name === 'AbortError') return;
        setApiState({
          status: 'failed',
          data: null,
          error: err.message || 'Failed to load repository from GitHub.'
        });
      }
    },
    [repoInput, project, onUpdateProject]
  );

  // If the project already has a linked repo, fetch its latest data on mount
  useEffect(() => {
    const linkedRepo = project?.githubRepo;
    if (!linkedRepo) return undefined;

    const controller = new AbortController();
    fetchGitHubProjectData(linkedRepo, controller.signal)
      .then((data) => {
        setApiState({ status: 'succeeded', data, error: null });
      })
      .catch((err) => {
        if (err.name === 'AbortError') return;
        setApiState({
          status: 'failed',
          data: null,
          error: err.message || 'Failed to load repository from GitHub.'
        });
      });

    return () => controller.abort();
  }, [project?.id, project?.githubRepo]);

  const handleFormSubmit = useCallback(
    (e) => {
      e.preventDefault();
      handleFetchRepository(repoInput);
    },
    [handleFetchRepository, repoInput]
  );

  const handleDisconnectRepo = useCallback(() => {
    setRepoInput('');
    setValidationError('');
    setApiState({ status: 'idle', data: null, error: null });
    if (project && onUpdateProject) {
      onUpdateProject({ id: project.id, githubRepo: '' });
    }
    repoInputRef.current?.focus();
  }, [project, onUpdateProject]);

  if (!project) {
    return (
      <section className="page-content" aria-label="Project Not Found">
        <div className="card" style={{ textAlign: 'center', padding: '48px 24px' }}>
          <FolderKanban size={36} style={{ color: 'var(--text-muted)', marginBottom: '10px' }} />
          <h2 style={{ fontSize: '1.15rem', marginBottom: '6px' }}>Project not found</h2>
          <p style={{ color: 'var(--text-muted)', fontSize: '0.88rem', marginBottom: '16px' }}>
            The requested project ID ({activeProjectId}) does not exist or was deleted.
          </p>
          <button
            type="button"
            className="btn-primary"
            onClick={() => navigate('/projects')}
            style={{ display: 'inline-flex', alignItems: 'center', gap: '6px' }}
          >
            <ArrowLeft size={15} />
            <span>Back to Projects</span>
          </button>
        </div>
      </section>
    );
  }

  return (
    <section className="page-content" aria-label={`Project ${project.name}`}>
      <header className="page-header">
        <div className="page-title-group">
          <div style={{ display: 'flex', alignItems: 'center', gap: '10px', marginBottom: '4px' }}>
            <button
              type="button"
              className="btn-secondary btn-sm"
              onClick={() => navigate('/projects')}
              style={{ display: 'inline-flex', alignItems: 'center', gap: '4px' }}
            >
              <ArrowLeft size={14} />
              <span>Projects</span>
            </button>
            <span className="status-pill status-active">
              <span className="status-pill-dot" />
              {project.status}
            </span>
          </div>
          <h1>{project.name}</h1>
          <p>{project.description}</p>
        </div>

        <div className="page-header-actions">
          <button
            type="button"
            className="btn-secondary"
            onClick={() => onOpenProjectTasks && onOpenProjectTasks(project.id)}
            style={{ display: 'inline-flex', alignItems: 'center', gap: '6px' }}
          >
            <ListTodo size={15} />
            <span>View Project Tasks ({projectMetrics.total})</span>
          </button>
        </div>
      </header>

      <div className="stats-grid" style={{ marginBottom: '20px' }}>
        <div className="stat-card">
          <div className="stat-label">Project Progress</div>
          <div className="stat-value">{project.progress}%</div>
          <div className="progress-track" style={{ height: '6px', marginTop: '8px' }}>
            <div
              className="progress-fill"
              style={{ width: `${project.progress}%`, background: 'var(--primary)' }}
            />
          </div>
        </div>

        <div className="stat-card">
          <div className="stat-label">Completed Tasks</div>
          <div className="stat-value">
            {projectMetrics.completed}/{projectMetrics.total}
          </div>
        </div>

        <div className="stat-card">
          <div className="stat-label">Overdue Tasks</div>
          <div
            className="stat-value"
            style={{ color: projectMetrics.overdue > 0 ? 'var(--danger)' : 'var(--text-main)' }}
          >
            {projectMetrics.overdue}
          </div>
        </div>

        <div className="stat-card">
          <div className="stat-label">Upcoming Deadlines</div>
          <div className="stat-value">{projectMetrics.upcoming}</div>
        </div>
      </div>

      <div className="card">
        <div className="card-header-row" style={{ flexWrap: 'wrap', gap: '12px', marginBottom: '16px' }}>
          <div>
            <h2 className="card-title" style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
              <GitBranch size={18} style={{ color: 'var(--primary)' }} />
              <span>GitHub Repository Integration</span>
            </h2>
            <p style={{ fontSize: '0.82rem', color: 'var(--text-muted)', marginTop: '2px' }}>
              Connect a public GitHub repository to track live stars, open issues, and recent commits.
            </p>
          </div>

          {apiState.status === 'succeeded' && (
            <button
              type="button"
              className="btn-secondary btn-sm"
              onClick={handleDisconnectRepo}
              style={{ display: 'inline-flex', alignItems: 'center', gap: '5px' }}
            >
              <Link2Off size={13} />
              <span>Disconnect</span>
            </button>
          )}
        </div>

        <form onSubmit={handleFormSubmit} className="github-connect-form" noValidate>
          <div className="github-input-wrap">
            <input
              ref={repoInputRef}
              type="text"
              className={`form-input ${validationError ? 'input-error' : ''}`}
              aria-label="GitHub repository"
              placeholder="owner/repo or https://github.com/owner/repo (e.g. facebook/react)"
              value={repoInput}
              onChange={(e) => {
                setRepoInput(e.target.value);
                if (validationError) setValidationError('');
              }}
            />
            {validationError && (
              <span className="field-error-text" role="alert">
                <AlertCircle size={12} /> {validationError}
              </span>
            )}
          </div>

          <button
            type="submit"
            className="btn-primary"
            disabled={apiState.status === 'loading'}
            style={{ display: 'inline-flex', alignItems: 'center', gap: '6px', height: '40px' }}
          >
            <RefreshCw size={14} className={apiState.status === 'loading' ? 'spin-icon' : ''} />
            <span>{apiState.status === 'loading' ? 'Connecting...' : 'Sync Repository'}</span>
          </button>
        </form>

        {apiState.status === 'loading' && (
          <div className="github-state-box" role="status" aria-live="polite">
            <Loader2 size={22} className="spin-icon" style={{ color: 'var(--primary)' }} />
            <span>Fetching repository data from GitHub...</span>
          </div>
        )}

        {apiState.status === 'failed' && (
          <div className="inline-error-banner" role="alert" style={{ marginTop: '14px', marginBottom: 0 }}>
            <AlertCircle size={16} />
            <span>{apiState.error}</span>
          </div>
        )}

        {apiState.status === 'idle' && (
          <div className="github-empty-state">
            <GitBranch size={24} style={{ color: 'var(--text-subtle)' }} />
            <p>No repository connected yet. Enter a repo above or try a quick preset:</p>
            <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap', justifyContent: 'center' }}>
              {['facebook/react', 'vitejs/vite', 'reduxjs/redux-toolkit'].map((preset) => (
                <button
                  key={preset}
                  type="button"
                  className="btn-secondary btn-sm"
                  onClick={() => {
                    setRepoInput(preset);
                    handleFetchRepository(preset);
                  }}
                >
                  {preset}
                </button>
              ))}
            </div>
          </div>
        )}

        {apiState.status === 'succeeded' && apiState.data && (
          <div className="github-repo-result">
            <div className="github-repo-header">
              <div>
                <a
                  href={apiState.data.htmlUrl}
                  target="_blank"
                  rel="noreferrer"
                  className="github-repo-title"
                >
                  <span>{apiState.data.fullName}</span>
                  <ExternalLink size={14} />
                </a>
                <p className="github-repo-desc">{apiState.data.description}</p>
              </div>
              <span className="status-pill status-completed">
                <CheckCircle2 size={12} style={{ marginRight: '4px' }} />
                Connected
              </span>
            </div>

            <div className="github-metrics-row">
              <div className="github-metric-pill">
                <Star size={14} style={{ color: '#F59E0B' }} />
                <span>{apiState.data.stars.toLocaleString()} Stars</span>
              </div>
              <div className="github-metric-pill">
                <GitFork size={14} style={{ color: 'var(--primary)' }} />
                <span>{apiState.data.forks.toLocaleString()} Forks</span>
              </div>
              <div className="github-metric-pill">
                <AlertCircle size={14} style={{ color: 'var(--danger)' }} />
                <span>{apiState.data.openIssues.toLocaleString()} Open Issues</span>
              </div>
              <div className="github-metric-pill">
                <Clock size={14} style={{ color: 'var(--text-muted)' }} />
                <span>{apiState.data.language}</span>
              </div>
            </div>

            <div style={{ marginTop: '14px' }}>
              <h3 style={{ fontSize: '0.86rem', fontWeight: 700, marginBottom: '8px' }}>
                Recent Commits
              </h3>
              {apiState.data.commits.length === 0 ? (
                <p style={{ fontSize: '0.82rem', color: 'var(--text-muted)' }}>
                  No recent commits found for this repository.
                </p>
              ) : (
                <div className="github-commits-list">
                  {apiState.data.commits.map((commit) => (
                    <div key={commit.sha + commit.message} className="github-commit-row">
                      <div className="github-commit-main">
                        <code className="github-commit-sha">{commit.sha}</code>
                        <span className="github-commit-msg">{commit.message}</span>
                      </div>
                      <div className="github-commit-meta">
                        <span>{commit.author}</span>
                        {commit.date && <span>• {formatActivityTimestamp(commit.date)}</span>}
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        )}
      </div>
    </section>
  );
}

export default ProjectDetailsView;
