import { useState, useMemo } from 'react';
import {
  Target,
  Zap,
  AlertTriangle,
  PieChart as PieChartIcon,
  BarChart3,
  Clock
} from 'lucide-react';
import { getDeadlineSummary, getPriorityMeta } from '../utils/taskUtils';

function ReportsView({ projects = [], tasks = [] }) {
  const [chartMode, setChartMode] = useState('pie');
  const [activeSegment, setActiveSegment] = useState(null);

  const metrics = useMemo(() => {
    const completed = tasks.filter((t) => t.status === 'DONE').length;
    const inProgress = tasks.filter((t) => t.status === 'IN PROGRESS').length;
    const inReview = tasks.filter((t) => t.status === 'REVIEW').length;
    const todo = tasks.filter((t) => t.status === 'TO DO').length;
    const total = tasks.length;
    const completionRate = total > 0 ? Math.round((completed / total) * 100) : 0;

    const deadlineSummary = getDeadlineSummary(tasks);

    const priorityCounts = {
      HIGH: tasks.filter((t) => getPriorityMeta(t.priority).key === 'HIGH').length,
      MED: tasks.filter((t) => getPriorityMeta(t.priority).key === 'MED').length,
      LOW: tasks.filter((t) => getPriorityMeta(t.priority).key === 'LOW').length
    };

    return {
      completed,
      inProgress,
      inReview,
      todo,
      total,
      completionRate,
      deadlineSummary,
      priorityCounts
    };
  }, [tasks]);

  const statusSegments = useMemo(() => {
    const raw = [
      { id: 'TO DO', label: 'To Do', count: metrics.todo, color: '#6366F1' },
      { id: 'IN PROGRESS', label: 'In Progress', count: metrics.inProgress, color: '#3B82F6' },
      { id: 'REVIEW', label: 'In Review', count: metrics.inReview, color: '#F59E0B' },
      { id: 'DONE', label: 'Completed', count: metrics.completed, color: '#10B981' }
    ];
    return raw.map((item) => ({
      ...item,
      pct: metrics.total > 0 ? Math.round((item.count / metrics.total) * 100) : 0
    }));
  }, [metrics]);

  const deadlineBars = useMemo(() => {
    const items = [
      { id: 'overdue', label: 'Overdue', count: metrics.deadlineSummary.overdue, color: '#EF4444' },
      { id: 'today', label: 'Today', count: metrics.deadlineSummary.dueToday, color: '#F59E0B' },
      { id: 'week', label: 'This Week', count: metrics.deadlineSummary.thisWeek, color: '#6366F1' },
      { id: 'high', label: 'High Prio', count: metrics.priorityCounts.HIGH, color: '#EC4899' },
      { id: 'done', label: 'Done', count: metrics.completed, color: '#10B981' }
    ];
    const maxCount = Math.max(1, ...items.map((i) => i.count));
    return items.map((item) => ({
      ...item,
      heightPct: Math.round((item.count / maxCount) * 100)
    }));
  }, [metrics]);

  // SVG Donut geometry
  const radius = 56;
  const circumference = 2 * Math.PI * radius;

  const pieSlices = useMemo(() => {
    if (metrics.total === 0) return [];
    let cumulativeFraction = 0;
    return statusSegments
      .filter((s) => s.count > 0)
      .map((segment) => {
        const fraction = segment.count / metrics.total;
        const dashLength = fraction * circumference;
        const dashOffset = -cumulativeFraction * circumference;
        cumulativeFraction += fraction;
        return {
          ...segment,
          dashArray: `${dashLength} ${circumference}`,
          dashOffset
        };
      });
  }, [statusSegments, metrics.total, circumference]);

  const focusedSlice = statusSegments.find((s) => s.id === activeSegment) || null;

  return (
    <section className="page-content" aria-label="Productivity Reports">
      <header className="page-header">
        <div className="page-title-group">
          <h1>Productivity & Task Reports</h1>
          <p>Live task distribution, deadline health, and project progress metrics.</p>
        </div>
      </header>

      <div className="stats-grid">
        <div className="stat-card">
          <div className="stat-card-top">
            <div className="stat-icon-wrapper" style={{ background: '#ECFDF5', color: '#10B981' }}>
              <Target size={20} strokeWidth={2.2} />
            </div>
            <span className="stat-badge positive">{metrics.completed}/{metrics.total} Done</span>
          </div>
          <div>
            <div className="stat-label">Completion Rate</div>
            <div className="stat-value">{metrics.completionRate}%</div>
          </div>
        </div>

        <div className="stat-card">
          <div className="stat-card-top">
            <div className="stat-icon-wrapper" style={{ background: '#EFF6FF', color: '#3B82F6' }}>
              <Zap size={20} strokeWidth={2.2} />
            </div>
            <span className="stat-badge" style={{ background: '#EFF6FF', color: '#2563EB' }}>Active</span>
          </div>
          <div>
            <div className="stat-label">In Progress</div>
            <div className="stat-value">{metrics.inProgress}</div>
          </div>
        </div>

        <div className="stat-card">
          <div className="stat-card-top">
            <div
              className="stat-icon-wrapper"
              style={{
                background: metrics.deadlineSummary.overdue > 0 ? '#FEF2F2' : '#EEF2FF',
                color: metrics.deadlineSummary.overdue > 0 ? '#EF4444' : '#6366F1'
              }}
            >
              <Clock size={20} strokeWidth={2.2} />
            </div>
            <span
              className={`stat-badge ${metrics.deadlineSummary.overdue > 0 ? 'negative' : 'positive'}`}
            >
              {metrics.deadlineSummary.dueToday} Due Today
            </span>
          </div>
          <div>
            <div className="stat-label">Overdue Tasks</div>
            <div className="stat-value">{metrics.deadlineSummary.overdue}</div>
          </div>
        </div>

        <div className="stat-card">
          <div className="stat-card-top">
            <div className="stat-icon-wrapper" style={{ background: '#FEF3C7', color: '#D97706' }}>
              <AlertTriangle size={20} strokeWidth={2.2} />
            </div>
            <span className="stat-badge" style={{ background: '#FEF3C7', color: '#D97706' }}>
              {metrics.priorityCounts.HIGH} High Prio
            </span>
          </div>
          <div>
            <div className="stat-label">Tasks in Review</div>
            <div className="stat-value">{metrics.inReview}</div>
          </div>
        </div>
      </div>

      <div className="reports-charts-grid">
        <div className="card">
          <div className="card-header-row" style={{ flexWrap: 'wrap', gap: '10px', marginBottom: '16px' }}>
            <div>
              <h3 className="card-title" style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                {chartMode === 'pie' ? (
                  <PieChartIcon size={18} style={{ color: 'var(--primary)' }} />
                ) : (
                  <BarChart3 size={18} style={{ color: 'var(--primary)' }} />
                )}
                <span>
                  {chartMode === 'pie' ? 'Task Status Breakdown' : 'Deadline & Priority Overview'}
                </span>
              </h3>
              <p style={{ fontSize: '0.78rem', color: 'var(--text-muted)', marginTop: '2px' }}>
                Live distribution across {metrics.total} {metrics.total === 1 ? 'task' : 'tasks'}
              </p>
            </div>

            <div className="view-switcher-pill" role="tablist" aria-label="Chart type">
              <button
                type="button"
                role="tab"
                aria-selected={chartMode === 'pie'}
                className={`view-switcher-btn ${chartMode === 'pie' ? 'active' : ''}`}
                onClick={() => setChartMode('pie')}
              >
                <PieChartIcon size={13} />
                <span>Pie Chart</span>
              </button>
              <button
                type="button"
                role="tab"
                aria-selected={chartMode === 'bar'}
                className={`view-switcher-btn ${chartMode === 'bar' ? 'active' : ''}`}
                onClick={() => setChartMode('bar')}
              >
                <BarChart3 size={13} />
                <span>Bar Graph</span>
              </button>
            </div>
          </div>

          {metrics.total === 0 ? (
            <div style={{ textAlign: 'center', padding: '44px 16px', color: 'var(--text-muted)', fontSize: '0.88rem' }}>
              No tasks available yet. Create tasks to visualize live analytics.
            </div>
          ) : chartMode === 'pie' ? (
            <div className="reports-pie-layout">
              <div className="reports-pie-svg-wrap">
                <svg viewBox="0 0 160 160" className="reports-pie-svg" role="img" aria-label="Task status distribution pie chart">
                  <circle
                    cx="80"
                    cy="80"
                    r={radius}
                    fill="transparent"
                    stroke="var(--bg-subtle)"
                    strokeWidth="22"
                  />
                  {pieSlices.map((slice) => {
                    const isFocused = activeSegment === slice.id;
                    return (
                      <circle
                        key={slice.id}
                        cx="80"
                        cy="80"
                        r={radius}
                        fill="transparent"
                        stroke={slice.color}
                        strokeWidth={isFocused ? 26 : 22}
                        strokeDasharray={slice.dashArray}
                        strokeDashoffset={slice.dashOffset}
                        transform="rotate(-90 80 80)"
                        style={{
                          cursor: 'pointer',
                          opacity: activeSegment && !isFocused ? 0.45 : 1,
                          transition: 'all 0.2s ease'
                        }}
                        onMouseEnter={() => setActiveSegment(slice.id)}
                        onMouseLeave={() => setActiveSegment(null)}
                        onClick={() =>
                          setActiveSegment((prev) => (prev === slice.id ? null : slice.id))
                        }
                      >
                        <title>{`${slice.label}: ${slice.count} (${slice.pct}%)`}</title>
                      </circle>
                    );
                  })}
                </svg>

                <div className="reports-pie-center">
                  <span className="reports-pie-center-value">
                    {focusedSlice ? `${focusedSlice.pct}%` : `${metrics.completionRate}%`}
                  </span>
                  <span className="reports-pie-center-label">
                    {focusedSlice ? focusedSlice.label : 'Completed'}
                  </span>
                </div>
              </div>

              <div className="reports-pie-legend">
                {statusSegments.map((seg) => {
                  const isFocused = activeSegment === seg.id;
                  return (
                    <button
                      key={seg.id}
                      type="button"
                      className={`reports-legend-row ${isFocused ? 'active' : ''}`}
                      onMouseEnter={() => setActiveSegment(seg.id)}
                      onMouseLeave={() => setActiveSegment(null)}
                      onClick={() =>
                        setActiveSegment((prev) => (prev === seg.id ? null : seg.id))
                      }
                    >
                      <span className="reports-legend-left">
                        <span className="reports-legend-dot" style={{ background: seg.color }} />
                        <span>{seg.label}</span>
                      </span>
                      <span className="reports-legend-right">
                        <strong>{seg.count}</strong>
                        <span className="reports-legend-pct">({seg.pct}%)</span>
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>
          ) : (
            <div className="reports-bar-chart" role="img" aria-label="Deadline and priority bar graph">
              {deadlineBars.map((bar) => (
                <div key={bar.id} className="reports-bar-col">
                  <span className="reports-bar-value" style={{ color: bar.color }}>
                    {bar.count}
                  </span>
                  <div className="reports-bar-track">
                    <div
                      className="reports-bar-fill"
                      style={{
                        height: `${Math.max(bar.heightPct, bar.count > 0 ? 10 : 0)}%`,
                        background: bar.color
                      }}
                      title={`${bar.label}: ${bar.count}`}
                    />
                  </div>
                  <span className="reports-bar-label">{bar.label}</span>
                </div>
              ))}
            </div>
          )}
        </div>

        <div className="card">
          <h3 className="card-title" style={{ marginBottom: '16px', display: 'flex', alignItems: 'center', gap: '8px' }}>
            <Target size={18} style={{ color: 'var(--primary)' }} />
            <span>Project Health & Milestones</span>
          </h3>
          <div style={{ display: 'flex', flexDirection: 'column', gap: '14px' }}>
            {projects.length === 0 ? (
              <div style={{ textAlign: 'center', padding: '30px', color: 'var(--text-muted)' }}>
                No active projects to report on.
              </div>
            ) : (
              projects.map((p) => (
                <div key={p.id} style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '12px' }}>
                  <div style={{ minWidth: '150px' }}>
                    <div style={{ fontWeight: 600, fontSize: '0.88rem' }}>{p.name}</div>
                    <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>Due: {p.dueDate}</div>
                  </div>

                  <div className="progress-track" style={{ flex: 1, height: '8px' }}>
                    <div
                      className="progress-fill"
                      style={{
                        width: `${p.progress}%`,
                        background:
                          p.progress > 80
                            ? 'var(--success)'
                            : p.progress < 50
                            ? 'var(--warning)'
                            : 'var(--primary)'
                      }}
                    />
                  </div>

                  <span style={{ fontSize: '0.82rem', fontWeight: 700, minWidth: '35px', textAlign: 'right' }}>
                    {p.progress}%
                  </span>
                </div>
              ))
            )}
          </div>
        </div>
      </div>
    </section>
  );
}

export default ReportsView;
