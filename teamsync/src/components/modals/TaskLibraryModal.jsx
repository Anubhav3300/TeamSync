import { useState, useEffect, useMemo, useCallback, useRef } from 'react';
import {
  X,
  BookOpen,
  Plus,
  RefreshCw,
  Search,
  AlertCircle,
  Loader2,
  Check
} from 'lucide-react';
import { fetchTaskLibraryFromDummyJson } from '../../services/dummyJsonService';
import { getRelativeDateKey } from '../../utils/dateUtils';
import { getPriorityMeta } from '../../utils/taskUtils';

function TaskLibraryModalContent({
  onClose,
  onImportTask,
  projects = [],
  existingTasks = [],
  currentUser
}) {
  const [libraryState, setLibraryState] = useState({
    status: 'loading',
    items: [],
    error: null
  });
  const [searchTerm, setSearchTerm] = useState('');
  const [targetProjectId, setTargetProjectId] = useState(projects[0]?.id || 'proj-1');
  const [importedIds, setImportedIds] = useState(() => new Set());

  const searchRef = useRef(null);
  const abortRef = useRef(null);

  const loadTaskLibrary = useCallback(async () => {
    abortRef.current?.abort();
    const controller = new AbortController();
    abortRef.current = controller;

    setLibraryState((prev) => ({ ...prev, status: 'loading', error: null }));

    try {
      const items = await fetchTaskLibraryFromDummyJson(controller.signal);
      setLibraryState({ status: 'succeeded', items, error: null });
    } catch (err) {
      if (err.name === 'AbortError') return;
      setLibraryState({
        status: 'failed',
        items: [],
        error: err.message || 'Failed to load task templates.'
      });
    }
  }, []);

  useEffect(() => {
    searchRef.current?.focus();
    const controller = new AbortController();
    abortRef.current = controller;

    fetchTaskLibraryFromDummyJson(controller.signal)
      .then((items) => {
        setLibraryState({ status: 'succeeded', items, error: null });
      })
      .catch((err) => {
        if (err.name === 'AbortError') return;
        setLibraryState({
          status: 'failed',
          items: [],
          error: err.message || 'Failed to load task templates.'
        });
      });

    return () => controller.abort();
  }, []);

  const existingTitleSet = useMemo(() => {
    return new Set(existingTasks.map((t) => String(t.title || '').toLowerCase().trim()));
  }, [existingTasks]);

  const filteredItems = useMemo(() => {
    const q = searchTerm.toLowerCase().trim();
    if (!q) return libraryState.items;
    return libraryState.items.filter((item) => item.title.toLowerCase().includes(q));
  }, [libraryState.items, searchTerm]);

  const targetProject = useMemo(
    () => projects.find((p) => p.id === targetProjectId) || projects[0],
    [projects, targetProjectId]
  );

  const handleImportTemplate = useCallback(
    (item) => {
      if (!onImportTask) return;
      const offsetDays = (item.externalId % 5) + 1;
      onImportTask({
        id: `tsk-${Date.now()}-${item.externalId}`,
        title: item.title,
        description: `Imported from Task Library (DummyJSON #${item.externalId}).`,
        projectId: targetProject?.id || 'proj-1',
        projectName: targetProject?.name || 'General Initiative',
        status: item.status,
        priority: item.priority,
        assigneeId: currentUser?.id || 'usr-1',
        assigneeName: currentUser?.name || 'Rohan Verma',
        assigneeAvatar: currentUser?.avatar || null,
        dueDate: getRelativeDateKey(offsetDays),
        commentsCount: 0,
        attachmentsCount: 0,
        subtasks: [],
        comments: []
      });
      setImportedIds((prev) => new Set(prev).add(item.id));
    },
    [onImportTask, targetProject, currentUser]
  );

  return (
    <div className="modal-overlay" onClick={onClose}>
      <div
        className="modal-card"
        style={{ maxWidth: '620px' }}
        onClick={(e) => e.stopPropagation()}
        role="dialog"
        aria-modal="true"
        aria-label="New Task Library"
      >
        <div className="modal-header">
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
            <BookOpen size={19} style={{ color: 'var(--primary)' }} />
            <div>
              <h3 className="modal-title">New Task Library</h3>
              <p style={{ fontSize: '0.78rem', color: 'var(--text-muted)', marginTop: '1px' }}>
                Import ready-to-use task templates from DummyJSON REST API
              </p>
            </div>
          </div>
          <button type="button" className="modal-close-btn" onClick={onClose} aria-label="Close">
            <X size={18} />
          </button>
        </div>

        <div className="modal-body" style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
          <div style={{ display: 'flex', gap: '10px', flexWrap: 'wrap', alignItems: 'center' }}>
            <div className="nav-search-container" style={{ flex: 1, minWidth: '180px' }}>
              <Search size={14} style={{ color: 'var(--text-subtle)', flexShrink: 0 }} />
              <input
                ref={searchRef}
                type="text"
                className="nav-search-input"
                placeholder="Filter task templates..."
                aria-label="Search task library"
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
              />
            </div>

            {projects.length > 0 && (
              <select
                className="form-select"
                aria-label="Target project"
                style={{ width: '185px' }}
                value={targetProjectId}
                onChange={(e) => setTargetProjectId(e.target.value)}
              >
                {projects.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.name}
                  </option>
                ))}
              </select>
            )}

            <button
              type="button"
              className="btn-secondary btn-sm"
              onClick={loadTaskLibrary}
              disabled={libraryState.status === 'loading'}
              style={{ display: 'inline-flex', alignItems: 'center', gap: '5px' }}
            >
              <RefreshCw size={13} className={libraryState.status === 'loading' ? 'spin-icon' : ''} />
              <span>Refresh</span>
            </button>
          </div>

          {libraryState.status === 'loading' && (
            <div className="github-state-box" role="status" style={{ marginTop: 0 }}>
              <Loader2 size={18} className="spin-icon" style={{ color: 'var(--primary)' }} />
              <span>Loading task templates from DummyJSON...</span>
            </div>
          )}

          {libraryState.status === 'failed' && (
            <div className="inline-error-banner" role="alert" style={{ marginBottom: 0 }}>
              <AlertCircle size={15} />
              <span style={{ flex: 1 }}>{libraryState.error}</span>
              <button type="button" className="btn-secondary btn-sm" onClick={loadTaskLibrary}>
                Retry
              </button>
            </div>
          )}

          {libraryState.status === 'succeeded' && filteredItems.length === 0 && (
            <div className="github-empty-state" style={{ marginTop: 0 }}>
              <BookOpen size={22} style={{ color: 'var(--text-subtle)' }} />
              <p>No task templates match your filter.</p>
            </div>
          )}

          {libraryState.status === 'succeeded' && filteredItems.length > 0 && (
            <div className="task-library-list">
              {filteredItems.map((item) => {
                const alreadyAdded =
                  importedIds.has(item.id) ||
                  existingTitleSet.has(item.title.toLowerCase().trim());
                const priorityMeta = getPriorityMeta(item.priority);

                return (
                  <div key={item.id} className="task-library-row">
                    <div className="task-library-info">
                      <div className="task-library-title">{item.title}</div>
                      <div style={{ display: 'flex', gap: '6px', alignItems: 'center', marginTop: '3px' }}>
                        <span className={`priority-tag ${priorityMeta.className}`}>
                          {priorityMeta.badgeLabel}
                        </span>
                        <span style={{ fontSize: '0.72rem', color: 'var(--text-muted)' }}>
                          Default: {item.status}
                        </span>
                      </div>
                    </div>

                    <button
                      type="button"
                      className={alreadyAdded ? 'btn-secondary btn-sm' : 'btn-primary btn-sm'}
                      disabled={alreadyAdded}
                      onClick={() => handleImportTemplate(item)}
                      style={{ display: 'inline-flex', alignItems: 'center', gap: '4px', flexShrink: 0 }}
                    >
                      {alreadyAdded ? (
                        <>
                          <Check size={13} />
                          <span>Added</span>
                        </>
                      ) : (
                        <>
                          <Plus size={13} />
                          <span>Add Task</span>
                        </>
                      )}
                    </button>
                  </div>
                );
              })}
            </div>
          )}
        </div>

        <div className="modal-footer">
          <button type="button" className="btn-secondary" onClick={onClose}>
            Done
          </button>
        </div>
      </div>
    </div>
  );
}

function TaskLibraryModal({ isOpen, ...rest }) {
  if (!isOpen) return null;
  return <TaskLibraryModalContent {...rest} />;
}

export default TaskLibraryModal;
