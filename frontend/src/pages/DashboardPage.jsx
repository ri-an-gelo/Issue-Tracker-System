import { useEffect, useState, useCallback } from 'react';
import { Link } from 'react-router-dom';
import {
  Plus,
  Users,
  Layers,
  CircleDot,
  Clock,
  CheckCircle2,
  AlertTriangle,
  FilePlus2,
  UserCheck,
  ArrowRight,
  Activity,
} from 'lucide-react';
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  PieChart,
  Pie,
  Cell,
  Legend,
} from 'recharts';
import PageHeader from '../components/PageHeader';
import StatCard from '../components/StatCard';
import LoadingSpinner from '../components/LoadingSpinner';
import EmptyState from '../components/EmptyState';
import { StatusBadge, PriorityBadge } from '../components/Badges';
import { useAuth } from '../context/AuthContext';
import { fetchDashboardStats, fetchRecentIssues } from '../services/dashboardService';
import { getErrorMessage } from '../services/api';
import { STATUS_COLORS, PRIORITY_COLORS } from '../utils/constants';
import { formatDate, formatDateTime, formatActionLabel } from '../utils/formatters';

export default function DashboardPage() {
  const { user, isAdmin } = useAuth();
  const [stats, setStats] = useState(null);
  const [recent, setRecent] = useState({ recentCreated: [], recentUpdated: [], assignedTasks: [] });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const loadDashboard = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const [statsRes, recentRes] = await Promise.all([
        fetchDashboardStats(),
        fetchRecentIssues(5),
      ]);
      setStats(statsRes.data);
      setRecent(recentRes.data);
    } catch (err) {
      setError(getErrorMessage(err, 'Failed to load dashboard data.'));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadDashboard();
  }, [loadDashboard]);

  if (loading) return <LoadingSpinner label="Loading dashboard metrics..." />;

  if (error) {
    return (
      <div className="its-card p-4 text-center">
        <p className="text-danger mb-3">{error}</p>
        <button type="button" className="btn btn-primary btn-sm" onClick={loadDashboard}>
          Retry
        </button>
      </div>
    );
  }

  const statusData = stats?.statusDistribution || [];
  const priorityData = stats?.priorityDistribution || [];
  const hasAnyStatusData = statusData.some((d) => d.value > 0);

  return (
    <div>
      <PageHeader
        title={isAdmin ? 'Admin Dashboard' : `Welcome back, ${user?.name?.split(' ')[0] || 'there'}`}
        description={
          isAdmin
            ? 'System-wide overview of users, issues, priorities, and recent team activity.'
            : 'Overview of issues you created, tasks assigned to you, and current progress.'
        }
        action={
          <Link to="/issues/new" className="btn btn-primary d-inline-flex align-items-center gap-2">
            <Plus size={16} />
            Create Issue
          </Link>
        }
      />

      {/* KPI Stat Cards */}
      {isAdmin ? (
        <div className="row g-3 mb-4">
          <div className="col-6 col-xl-2">
            <StatCard
              label="Total Users"
              value={stats.totalUsers}
              icon={Users}
              iconBg="#eef2ff"
              iconColor="#4f46e5"
            />
          </div>
          <div className="col-6 col-xl-2">
            <StatCard
              label="Total Issues"
              value={stats.totalIssues}
              icon={Layers}
              iconBg="#f1f5f9"
              iconColor="#334155"
            />
          </div>
          <div className="col-6 col-xl-2">
            <StatCard
              label="Open"
              value={stats.openIssues}
              icon={CircleDot}
              iconBg="#eff6ff"
              iconColor="#1d4ed8"
            />
          </div>
          <div className="col-6 col-xl-2">
            <StatCard
              label="In Progress"
              value={stats.inProgressIssues}
              icon={Clock}
              iconBg="#fffbeb"
              iconColor="#b45309"
            />
          </div>
          <div className="col-6 col-xl-2">
            <StatCard
              label="Closed"
              value={stats.closedIssues}
              icon={CheckCircle2}
              iconBg="#ecfdf5"
              iconColor="#047857"
            />
          </div>
          <div className="col-6 col-xl-2">
            <StatCard
              label="High / Critical"
              value={stats.highPriorityIssues}
              icon={AlertTriangle}
              iconBg="#fef2f2"
              iconColor="#b91c1c"
            />
          </div>
        </div>
      ) : (
        <div className="row g-3 mb-4">
          <div className="col-6 col-lg">
            <StatCard
              label="Created by Me"
              value={stats.createdByMe}
              icon={FilePlus2}
              iconBg="#eef2ff"
              iconColor="#4f46e5"
            />
          </div>
          <div className="col-6 col-lg">
            <StatCard
              label="Assigned to Me"
              value={stats.assignedToMe}
              icon={UserCheck}
              iconBg="#f0f9ff"
              iconColor="#0369a1"
            />
          </div>
          <div className="col-4 col-lg">
            <StatCard
              label="Open"
              value={stats.openIssues}
              icon={CircleDot}
              iconBg="#eff6ff"
              iconColor="#1d4ed8"
            />
          </div>
          <div className="col-4 col-lg">
            <StatCard
              label="In Progress"
              value={stats.inProgressIssues}
              icon={Clock}
              iconBg="#fffbeb"
              iconColor="#b45309"
            />
          </div>
          <div className="col-4 col-lg">
            <StatCard
              label="Closed"
              value={stats.closedIssues}
              icon={CheckCircle2}
              iconBg="#ecfdf5"
              iconColor="#047857"
            />
          </div>
        </div>
      )}

      {/* Charts */}
      <div className="row g-3 mb-4">
        <div className="col-12 col-lg-6">
          <div className="its-card p-3 p-md-4 h-100">
            <h2 className="h6 fw-semibold mb-3">Status Distribution</h2>
            {hasAnyStatusData ? (
              <div style={{ width: '100%', height: 260 }}>
                <ResponsiveContainer>
                  <PieChart>
                    <Pie
                      data={statusData}
                      dataKey="value"
                      nameKey="name"
                      cx="50%"
                      cy="50%"
                      innerRadius={62}
                      outerRadius={92}
                      paddingAngle={3}
                    >
                      {statusData.map((entry) => (
                        <Cell
                          key={entry.name}
                          fill={STATUS_COLORS[entry.name]?.chart || '#64748b'}
                        />
                      ))}
                    </Pie>
                    <Tooltip />
                    <Legend verticalAlign="bottom" height={32} />
                  </PieChart>
                </ResponsiveContainer>
              </div>
            ) : (
              <EmptyState
                title="No issue status data yet"
                description="Create your first issue to see status distribution charts."
              />
            )}
          </div>
        </div>

        <div className="col-12 col-lg-6">
          <div className="its-card p-3 p-md-4 h-100">
            <h2 className="h6 fw-semibold mb-3">Priority Breakdown</h2>
            <div style={{ width: '100%', height: 260 }}>
              <ResponsiveContainer>
                <BarChart data={priorityData} margin={{ top: 8, right: 12, left: -16, bottom: 0 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" vertical={false} />
                  <XAxis dataKey="name" tick={{ fill: '#475569', fontSize: 12 }} />
                  <YAxis allowDecimals={false} tick={{ fill: '#475569', fontSize: 12 }} />
                  <Tooltip />
                  <Bar dataKey="value" name="Issues" radius={[6, 6, 0, 0]} maxBarSize={48}>
                    {priorityData.map((entry) => (
                      <Cell
                        key={entry.name}
                        fill={PRIORITY_COLORS[entry.name]?.chart || '#6366f1'}
                      />
                    ))}
                  </Bar>
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>
        </div>
      </div>

      {/* Lists */}
      <div className="row g-3">
        <div className="col-12 col-lg-7">
          <div className="its-card h-100">
            <div className="d-flex align-items-center justify-content-between px-4 py-3 border-bottom">
              <h2 className="h6 fw-semibold mb-0">
                {isAdmin ? 'Recent Issues' : 'Recent Accessible Issues'}
              </h2>
              <Link
                to="/issues"
                className="small fw-medium text-decoration-none d-inline-flex align-items-center gap-1"
                style={{ color: '#4f46e5' }}
              >
                View all <ArrowRight size={14} />
              </Link>
            </div>
            {recent.recentCreated.length === 0 ? (
              <EmptyState
                title="No issues found"
                description="Once issues are created, the latest entries will appear here."
                action={
                  <Link to="/issues/new" className="btn btn-sm btn-primary">
                    Create Issue
                  </Link>
                }
              />
            ) : (
              <div className="table-responsive">
                <table className="table its-table mb-0 align-middle">
                  <thead>
                    <tr>
                      <th>Issue</th>
                      <th>Priority</th>
                      <th>Status</th>
                      <th>Created</th>
                    </tr>
                  </thead>
                  <tbody>
                    {recent.recentCreated.map((issue) => (
                      <tr key={issue.id}>
                        <td style={{ maxWidth: 260 }}>
                          <Link
                            to={`/issues/${issue.id}`}
                            className="text-decoration-none text-dark fw-medium d-block text-truncate"
                          >
                            <span className="text-muted font-monospace small me-2">#{issue.id}</span>
                            {issue.title}
                          </Link>
                        </td>
                        <td>
                          <PriorityBadge priority={issue.priority} />
                        </td>
                        <td>
                          <StatusBadge status={issue.status} />
                        </td>
                        <td className="small text-muted text-nowrap">
                          {formatDate(issue.created_at)}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </div>

        <div className="col-12 col-lg-5">
          {isAdmin ? (
            <div className="its-card h-100">
              <div className="d-flex align-items-center justify-content-between px-4 py-3 border-bottom">
                <h2 className="h6 fw-semibold mb-0 d-flex align-items-center gap-2">
                  <Activity size={16} className="text-primary" />
                  Recent Activity
                </h2>
              </div>
              <div className="p-3">
                {stats.recentActivity?.length ? (
                  <div className="timeline">
                    {stats.recentActivity.map((item) => (
                      <div key={item.id} className="timeline-item">
                        <span className="timeline-dot" />
                        <div className="small">
                          <span className="fw-semibold text-dark">{item.changed_by_name}</span>{' '}
                          <span className="text-muted">{formatActionLabel(item.action_type).toLowerCase()}</span>{' '}
                          on{' '}
                          <Link
                            to={`/issues/${item.issue_id}`}
                            className="fw-medium text-decoration-none"
                            style={{ color: '#4f46e5' }}
                          >
                            #{item.issue_id}
                          </Link>
                        </div>
                        <div className="text-muted" style={{ fontSize: '0.75rem' }}>
                          {formatDateTime(item.changed_at)}
                        </div>
                      </div>
                    ))}
                  </div>
                ) : (
                  <EmptyState
                    icon={Activity}
                    title="No activity yet"
                    description="Issue creations, status changes, and comments will appear here."
                  />
                )}
              </div>
            </div>
          ) : (
            <div className="its-card h-100">
              <div className="d-flex align-items-center justify-content-between px-4 py-3 border-bottom">
                <h2 className="h6 fw-semibold mb-0">My Active Assigned Tasks</h2>
                <Link
                  to="/assigned"
                  className="small fw-medium text-decoration-none d-inline-flex align-items-center gap-1"
                  style={{ color: '#4f46e5' }}
                >
                  View all <ArrowRight size={14} />
                </Link>
              </div>
              <div className="p-3">
                {recent.assignedTasks.length === 0 ? (
                  <EmptyState
                    icon={CheckCircle2}
                    title="You're all caught up"
                    description="No open or in-progress issues are currently assigned to you."
                  />
                ) : (
                  <div className="d-flex flex-column gap-2">
                    {recent.assignedTasks.map((issue) => (
                      <Link
                        key={issue.id}
                        to={`/issues/${issue.id}`}
                        className="p-2 px-3 rounded border text-decoration-none text-dark d-flex align-items-center justify-content-between gap-2"
                        style={{ backgroundColor: '#f8fafc' }}
                      >
                        <div className="min-w-0">
                          <div className="small fw-semibold text-truncate">{issue.title}</div>
                          <div className="text-muted" style={{ fontSize: '0.75rem' }}>
                            #{issue.id} · Updated {formatDate(issue.updated_at)}
                          </div>
                        </div>
                        <PriorityBadge priority={issue.priority} />
                      </Link>
                    ))}
                  </div>
                )}
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Recently Updated Issues row for Admin */}
      {isAdmin && recent.recentUpdated.length > 0 && (
        <div className="its-card mt-3">
          <div className="px-4 py-3 border-bottom">
            <h2 className="h6 fw-semibold mb-0">Recently Updated Issues</h2>
          </div>
          <div className="table-responsive">
            <table className="table its-table mb-0 align-middle">
              <thead>
                <tr>
                  <th>ID</th>
                  <th>Title</th>
                  <th>Assigned To</th>
                  <th>Status</th>
                  <th>Last Updated</th>
                </tr>
              </thead>
              <tbody>
                {recent.recentUpdated.map((issue) => (
                  <tr key={issue.id}>
                    <td className="font-monospace small text-muted">#{issue.id}</td>
                    <td style={{ maxWidth: 320 }}>
                      <Link
                        to={`/issues/${issue.id}`}
                        className="fw-medium text-dark text-decoration-none d-block text-truncate"
                      >
                        {issue.title}
                      </Link>
                    </td>
                    <td className="small text-secondary">
                      {issue.assigned_to_name || <span className="text-muted fst-italic">Unassigned</span>}
                    </td>
                    <td>
                      <StatusBadge status={issue.status} />
                    </td>
                    <td className="small text-muted text-nowrap">
                      {formatDateTime(issue.updated_at)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
}
