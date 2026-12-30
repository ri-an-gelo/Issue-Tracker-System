import { useEffect, useState, useCallback } from 'react';
import { useParams, Link, useNavigate } from 'react-router-dom';
import {
  ArrowLeft,
  Pencil,
  Trash2,
  MessageSquare,
  Send,
  History,
  User,
  Calendar,
} from 'lucide-react';
import LoadingSpinner from '../components/LoadingSpinner';
import ConfirmDialog from '../components/ConfirmDialog';
import { StatusBadge, PriorityBadge, CategoryBadge, RoleBadge } from '../components/Badges';
import {
  fetchIssueById,
  fetchIssueComments,
  addIssueComment,
  updateIssueStatus,
  assignIssue,
  deleteIssue,
} from '../services/issueService';
import { fetchAssignableUsers } from '../services/userService';
import { getErrorMessage } from '../services/api';
import { useToast } from '../context/ToastContext';
import { STATUSES } from '../utils/constants';
import { formatDateTime, formatActionLabel, getInitials } from '../utils/formatters';

export default function IssueDetailsPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const toast = useToast();

  const [issue, setIssue] = useState(null);
  const [history, setHistory] = useState([]);
  const [permissions, setPermissions] = useState({});
  const [comments, setComments] = useState([]);
  const [users, setUsers] = useState([]);

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const [commentText, setCommentText] = useState('');
  const [commentError, setCommentError] = useState('');
  const [postingComment, setPostingComment] = useState(false);

  const [updatingStatus, setUpdatingStatus] = useState(false);
  const [updatingAssignee, setUpdatingAssignee] = useState(false);
  const [deleteDialogOpen, setDeleteDialogOpen] = useState(false);
  const [deleting, setDeleting] = useState(false);

  const loadAll = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const [issueRes, commentsRes, usersRes] = await Promise.all([
        fetchIssueById(id),
        fetchIssueComments(id),
        fetchAssignableUsers(),
      ]);
      setIssue(issueRes.data.issue);
      setHistory(issueRes.data.history);
      setPermissions(issueRes.data.permissions);
      setComments(commentsRes.data.comments);
      setUsers(usersRes.data.users);
    } catch (err) {
      setError(getErrorMessage(err, 'Failed to load issue details.'));
    } finally {
      setLoading(false);
    }
  }, [id]);

  useEffect(() => {
    loadAll();
  }, [loadAll]);

  const handleStatusChange = async (newStatus) => {
    setUpdatingStatus(true);
    try {
      await updateIssueStatus(id, newStatus);
      toast.success(`Status updated to "${newStatus}".`);
      await loadAll();
    } catch (err) {
      toast.error(getErrorMessage(err, 'Failed to update status.'));
    } finally {
      setUpdatingStatus(false);
    }
  };

  const handleAssignChange = async (value) => {
    setUpdatingAssignee(true);
    try {
      const assignedTo = value ? Number(value) : null;
      await assignIssue(id, assignedTo);
      toast.success(assignedTo ? 'Issue assignee updated.' : 'Issue unassigned.');
      await loadAll();
    } catch (err) {
      toast.error(getErrorMessage(err, 'Failed to update assignee.'));
    } finally {
      setUpdatingAssignee(false);
    }
  };

  const handleAddComment = async (e) => {
    e.preventDefault();
    setCommentError('');
    if (!commentText.trim()) {
      setCommentError('Please enter a comment before submitting.');
      return;
    }

    setPostingComment(true);
    try {
      await addIssueComment(id, commentText.trim());
      setCommentText('');
      toast.success('Comment posted.');
      await loadAll();
    } catch (err) {
      setCommentError(getErrorMessage(err, 'Failed to post comment.'));
    } finally {
      setPostingComment(false);
    }
  };

  const handleDelete = async () => {
    setDeleting(true);
    try {
      await deleteIssue(id);
      toast.success(`Issue #${id} deleted.`);
      navigate('/issues');
    } catch (err) {
      toast.error(getErrorMessage(err, 'Failed to delete issue.'));
    } finally {
      setDeleting(false);
      setDeleteDialogOpen(false);
    }
  };

  if (loading) return <LoadingSpinner label="Loading issue details..." />;

  if (error || !issue) {
    return (
      <div className="its-card p-4 text-center">
        <p className="text-danger mb-3">{error || 'Issue not found.'}</p>
        <Link to="/issues" className="btn btn-sm btn-outline-secondary">
          Back to Issues
        </Link>
      </div>
    );
  }

  return (
    <div>
      {/* Top Breadcrumb + Actions */}
      <div className="d-flex flex-column flex-sm-row align-items-sm-center justify-content-between gap-2 mb-3">
        <Link
          to="/issues"
          className="small text-muted text-decoration-none d-inline-flex align-items-center gap-1"
        >
          <ArrowLeft size={15} />
          Back to Issues
        </Link>
        <div className="d-flex gap-2">
          {permissions.canEdit && (
            <Link
              to={`/issues/${issue.id}/edit`}
              className="btn btn-sm btn-outline-secondary d-inline-flex align-items-center gap-1"
            >
              <Pencil size={14} />
              Edit Issue
            </Link>
          )}
          {permissions.canDelete && (
            <button
              type="button"
              className="btn btn-sm btn-outline-danger d-inline-flex align-items-center gap-1"
              onClick={() => setDeleteDialogOpen(true)}
            >
              <Trash2 size={14} />
              Delete
            </button>
          )}
        </div>
      </div>

      <div className="row g-3">
        {/* Main Column */}
        <div className="col-12 col-lg-8">
          {/* Issue Content Card */}
          <div className="its-card p-3 p-md-4 mb-3">
            <div className="d-flex flex-wrap align-items-center gap-2 mb-2">
              <span className="font-monospace small fw-semibold text-muted">#{issue.id}</span>
              <CategoryBadge category={issue.category} />
              <PriorityBadge priority={issue.priority} />
              <StatusBadge status={issue.status} />
            </div>

            <h1 className="h4 fw-bold mb-3" style={{ color: '#0f172a', letterSpacing: '-0.02em' }}>
              {issue.title}
            </h1>

            <div
              className="text-secondary p-3 rounded border"
              style={{
                backgroundColor: '#f8fafc',
                whiteSpace: 'pre-wrap',
                lineHeight: 1.65,
                fontSize: '0.94rem',
              }}
            >
              {issue.description}
            </div>
          </div>

          {/* Comments Section */}
          <div className="its-card p-3 p-md-4">
            <h2 className="h6 fw-semibold mb-3 d-flex align-items-center gap-2">
              <MessageSquare size={17} className="text-primary" />
              Comments ({comments.length})
            </h2>

            {comments.length === 0 ? (
              <p className="text-muted small mb-3">
                No comments yet. Start the discussion below.
              </p>
            ) : (
              <div className="d-flex flex-column gap-3 mb-4">
                {comments.map((comment) => (
                  <div
                    key={comment.id}
                    className="d-flex gap-3 p-3 rounded border"
                    style={{ backgroundColor: '#ffffff' }}
                  >
                    <span className="avatar-circle">{getInitials(comment.author_name)}</span>
                    <div className="flex-grow-1 min-w-0">
                      <div className="d-flex flex-wrap align-items-center gap-2 mb-1">
                        <span className="fw-semibold small text-dark">{comment.author_name}</span>
                        <RoleBadge role={comment.author_role} />
                        <span className="text-muted" style={{ fontSize: '0.76rem' }}>
                          {formatDateTime(comment.created_at)}
                        </span>
                      </div>
                      <p className="mb-0 small text-secondary" style={{ whiteSpace: 'pre-wrap' }}>
                        {comment.comment_text}
                      </p>
                    </div>
                  </div>
                ))}
              </div>
            )}

            <form onSubmit={handleAddComment} noValidate>
              <label htmlFor="new-comment" className="form-label">
                Add a Comment
              </label>
              <textarea
                id="new-comment"
                rows={3}
                className={`form-control mb-2 ${commentError ? 'is-invalid' : ''}`}
                placeholder="Write an update, question, or resolution note..."
                value={commentText}
                onChange={(e) => {
                  setCommentText(e.target.value);
                  if (commentError) setCommentError('');
                }}
              />
              {commentError && <div className="invalid-feedback d-block mb-2">{commentError}</div>}
              <div className="d-flex justify-content-end">
                <button
                  type="submit"
                  className="btn btn-primary btn-sm d-inline-flex align-items-center gap-2"
                  disabled={postingComment}
                >
                  <Send size={14} />
                  {postingComment ? 'Posting...' : 'Post Comment'}
                </button>
              </div>
            </form>
          </div>
        </div>

        {/* Side Metadata & History Column */}
        <div className="col-12 col-lg-4">
          <div className="its-card p-3 p-md-4 mb-3">
            <h2 className="h6 fw-semibold mb-3">Details</h2>

            <div className="mb-3">
              <label className="form-label mb-1">Status</label>
              {permissions.canUpdateStatus ? (
                <select
                  className="form-select form-select-sm"
                  value={issue.status}
                  disabled={updatingStatus}
                  onChange={(e) => handleStatusChange(e.target.value)}
                >
                  {STATUSES.map((s) => (
                    <option key={s} value={s}>
                      {s}
                    </option>
                  ))}
                </select>
              ) : (
                <div>
                  <StatusBadge status={issue.status} />
                </div>
              )}
            </div>

            <div className="mb-3">
              <label className="form-label mb-1">Assigned To</label>
              {permissions.canAssign ? (
                <select
                  className="form-select form-select-sm"
                  value={issue.assigned_to ? String(issue.assigned_to) : ''}
                  disabled={updatingAssignee}
                  onChange={(e) => handleAssignChange(e.target.value)}
                >
                  <option value="">Unassigned</option>
                  {users.map((u) => (
                    <option key={u.id} value={u.id}>
                      {u.name} ({u.role})
                    </option>
                  ))}
                </select>
              ) : (
                <div className="small d-flex align-items-center gap-2">
                  <User size={14} className="text-muted" />
                  {issue.assigned_to_name || (
                    <span className="text-muted fst-italic">Unassigned</span>
                  )}
                </div>
              )}
            </div>

            <hr className="my-3" />

            <dl className="row mb-0 small g-2">
              <dt className="col-5 text-muted fw-normal">Created By</dt>
              <dd className="col-7 mb-0 fw-medium text-dark">{issue.created_by_name}</dd>

              <dt className="col-5 text-muted fw-normal d-flex align-items-center gap-1">
                <Calendar size={13} /> Created
              </dt>
              <dd className="col-7 mb-0 text-secondary">{formatDateTime(issue.created_at)}</dd>

              <dt className="col-5 text-muted fw-normal d-flex align-items-center gap-1">
                <Calendar size={13} /> Updated
              </dt>
              <dd className="col-7 mb-0 text-secondary">{formatDateTime(issue.updated_at)}</dd>
            </dl>
          </div>

          <div className="its-card p-3 p-md-4">
            <h2 className="h6 fw-semibold mb-3 d-flex align-items-center gap-2">
              <History size={17} className="text-primary" />
              Activity History
            </h2>

            {history.length === 0 ? (
              <p className="text-muted small mb-0">No history events recorded yet.</p>
            ) : (
              <div className="timeline">
                {history.map((item) => (
                  <div key={item.id} className="timeline-item">
                    <span className="timeline-dot" />
                    <div className="small">
                      <span className="fw-semibold text-dark">{item.changed_by_name}</span>{' '}
                      <span className="text-muted">· {formatActionLabel(item.action_type)}</span>
                    </div>
                    {(item.old_value || item.new_value) && (
                      <div className="text-secondary mt-1" style={{ fontSize: '0.8rem' }}>
                        {item.old_value && item.new_value ? (
                          <>
                            <span className="text-muted">{item.old_value}</span> →{' '}
                            <span className="fw-medium text-dark">{item.new_value}</span>
                          </>
                        ) : (
                          item.new_value || item.old_value
                        )}
                      </div>
                    )}
                    <div className="text-muted mt-1" style={{ fontSize: '0.73rem' }}>
                      {formatDateTime(item.changed_at)}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>

      <ConfirmDialog
        isOpen={deleteDialogOpen}
        onClose={() => setDeleteDialogOpen(false)}
        onConfirm={handleDelete}
        title="Delete Issue"
        message={`Are you sure you want to permanently delete issue #${issue.id} ("${issue.title}")? This action cannot be undone.`}
        confirmText="Delete Issue"
        loading={deleting}
      />
    </div>
  );
}
