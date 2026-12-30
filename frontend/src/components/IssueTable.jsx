import { Link } from 'react-router-dom';
import { ArrowUpDown, Eye, Pencil, Trash2, MessageSquare } from 'lucide-react';
import { StatusBadge, PriorityBadge, CategoryBadge } from './Badges';
import { formatDate } from '../utils/formatters';
import { useAuth } from '../context/AuthContext';

export default function IssueTable({
  issues = [],
  sortBy,
  sortOrder,
  onSort,
  onDeleteRequest,
  onQuickStatusChange = null,
}) {
  const { user, isAdmin } = useAuth();

  const renderSortHeader = (label, columnKey) => (
    <button
      type="button"
      className="sort-btn"
      onClick={() => onSort(columnKey)}
      title={`Sort by ${label}`}
    >
      <span>{label}</span>
      <ArrowUpDown
        size={13}
        className={sortBy === columnKey ? 'text-primary' : 'opacity-50'}
      />
      {sortBy === columnKey && (
        <span className="visually-hidden">
          {sortOrder === 'asc' ? 'ascending' : 'descending'}
        </span>
      )}
    </button>
  );

  return (
    <div className="table-responsive">
      <table className="table its-table mb-0 align-middle">
        <thead>
          <tr>
            <th>{renderSortHeader('ID', 'id')}</th>
            <th>{renderSortHeader('Title', 'title')}</th>
            <th>{renderSortHeader('Category', 'category')}</th>
            <th>{renderSortHeader('Priority', 'priority')}</th>
            <th>{renderSortHeader('Status', 'status')}</th>
            <th>Created By</th>
            <th>Assigned To</th>
            <th>{renderSortHeader('Created Date', 'created_at')}</th>
            <th className="text-end">Actions</th>
          </tr>
        </thead>
        <tbody>
          {issues.map((issue) => {
            const canEdit = isAdmin || issue.created_by === user?.id;
            return (
              <tr key={issue.id}>
                <td>
                  <Link
                    to={`/issues/${issue.id}`}
                    className="fw-semibold text-decoration-none text-muted font-monospace small"
                  >
                    #{issue.id}
                  </Link>
                </td>
                <td style={{ maxWidth: 300 }}>
                  <div className="d-flex align-items-center gap-2">
                    <Link
                      to={`/issues/${issue.id}`}
                      className="fw-semibold text-dark text-decoration-none text-truncate"
                      title={issue.title}
                    >
                      {issue.title}
                    </Link>
                    {Number(issue.comments_count) > 0 && (
                      <span
                        className="its-comment-pill flex-shrink-0"
                        title={`${issue.comments_count} comment(s)`}
                      >
                        <MessageSquare size={11} />
                        {issue.comments_count}
                      </span>
                    )}
                  </div>
                </td>
                <td>
                  <CategoryBadge category={issue.category} />
                </td>
                <td>
                  <PriorityBadge priority={issue.priority} />
                </td>
                <td>
                  {onQuickStatusChange ? (
                    <select
                      className="form-select form-select-sm"
                      style={{ minWidth: 126 }}
                      value={issue.status}
                      aria-label={`Change status for issue #${issue.id}`}
                      onChange={(e) => onQuickStatusChange(issue.id, e.target.value)}
                    >
                      <option value="Open">Open</option>
                      <option value="In Progress">In Progress</option>
                      <option value="Closed">Closed</option>
                    </select>
                  ) : (
                    <StatusBadge status={issue.status} />
                  )}
                </td>
                <td className="small text-secondary text-nowrap">{issue.created_by_name}</td>
                <td className="small text-nowrap">
                  {issue.assigned_to_name ? (
                    <span className="text-dark fw-medium">{issue.assigned_to_name}</span>
                  ) : (
                    <span className="text-muted fst-italic">Unassigned</span>
                  )}
                </td>
                <td className="small text-muted text-nowrap">{formatDate(issue.created_at)}</td>
                <td>
                  <div className="d-flex justify-content-end gap-1">
                    <Link
                      to={`/issues/${issue.id}`}
                      className="btn btn-sm btn-outline-secondary btn-icon"
                      title="View issue"
                    >
                      <Eye size={14} />
                    </Link>
                    {canEdit && (
                      <Link
                        to={`/issues/${issue.id}/edit`}
                        className="btn btn-sm btn-outline-secondary btn-icon"
                        title="Edit issue"
                      >
                        <Pencil size={14} />
                      </Link>
                    )}
                    {isAdmin && onDeleteRequest && (
                      <button
                        type="button"
                        className="btn btn-sm btn-outline-danger btn-icon"
                        title="Delete issue"
                        onClick={() => onDeleteRequest(issue)}
                      >
                        <Trash2 size={14} />
                      </button>
                    )}
                  </div>
                </td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}
