import { useState, useEffect, useCallback } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { Plus } from 'lucide-react';
import PageHeader from '../components/PageHeader';
import IssueFilters from '../components/IssueFilters';
import IssueTable from '../components/IssueTable';
import Pagination from '../components/Pagination';
import LoadingSpinner from '../components/LoadingSpinner';
import EmptyState from '../components/EmptyState';
import ConfirmDialog from '../components/ConfirmDialog';
import { fetchIssues, deleteIssue, updateIssueStatus } from '../services/issueService';
import { fetchAssignableUsers } from '../services/userService';
import { getErrorMessage } from '../services/api';
import { useToast } from '../context/ToastContext';

const INITIAL_FILTERS = {
  search: '',
  status: '',
  priority: '',
  category: '',
  assignee: '',
  dateFrom: '',
  dateTo: '',
};

export default function IssuesListPage({
  scope = 'all',
  title = 'All Issues',
  description = 'Browse, search, filter, and manage issues.',
  allowQuickStatus = false,
}) {
  const [searchParams] = useSearchParams();
  const toast = useToast();

  const [filters, setFilters] = useState({
    ...INITIAL_FILTERS,
    search: scope === 'all' ? searchParams.get('search') || '' : '',
  });
  const [sortBy, setSortBy] = useState('created_at');
  const [sortOrder, setSortOrder] = useState('desc');
  const [page, setPage] = useState(1);

  const [issues, setIssues] = useState([]);
  const [pagination, setPagination] = useState(null);
  const [users, setUsers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const [issueToDelete, setIssueToDelete] = useState(null);
  const [deleting, setDeleting] = useState(false);

  // Sync topbar global search query param when navigating to /issues?search=...
  useEffect(() => {
    if (scope === 'all') {
      const q = searchParams.get('search') || '';
      setFilters((prev) => (prev.search === q ? prev : { ...prev, search: q }));
      setPage(1);
    }
  }, [searchParams, scope]);

  useEffect(() => {
    fetchAssignableUsers()
      .then((res) => setUsers(res.data.users))
      .catch(() => setUsers([]));
  }, []);

  const loadIssues = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const res = await fetchIssues({
        ...filters,
        scope,
        sortBy,
        sortOrder,
        page,
        limit: 10,
      });
      setIssues(res.data.issues);
      setPagination(res.data.pagination);
    } catch (err) {
      setError(getErrorMessage(err, 'Failed to load issues.'));
    } finally {
      setLoading(false);
    }
  }, [filters, scope, sortBy, sortOrder, page]);

  useEffect(() => {
    const timer = setTimeout(loadIssues, 200);
    return () => clearTimeout(timer);
  }, [loadIssues]);

  const handleFilterChange = (field, value) => {
    setFilters((prev) => ({ ...prev, [field]: value }));
    setPage(1);
  };

  const handleClearFilters = () => {
    setFilters(INITIAL_FILTERS);
    setPage(1);
  };

  const handleSort = (columnKey) => {
    if (sortBy === columnKey) {
      setSortOrder((prev) => (prev === 'asc' ? 'desc' : 'asc'));
    } else {
      setSortBy(columnKey);
      setSortOrder('asc');
    }
    setPage(1);
  };

  const handleQuickStatusChange = async (issueId, status) => {
    try {
      await updateIssueStatus(issueId, status);
      toast.success(`Issue #${issueId} moved to "${status}".`);
      loadIssues();
    } catch (err) {
      toast.error(getErrorMessage(err, 'Failed to update status.'));
    }
  };

  const handleConfirmDelete = async () => {
    if (!issueToDelete) return;
    setDeleting(true);
    try {
      await deleteIssue(issueToDelete.id);
      toast.success(`Issue #${issueToDelete.id} deleted successfully.`);
      setIssueToDelete(null);
      loadIssues();
    } catch (err) {
      toast.error(getErrorMessage(err, 'Failed to delete issue.'));
    } finally {
      setDeleting(false);
    }
  };

  return (
    <div>
      <PageHeader
        title={title}
        description={description}
        action={
          <Link to="/issues/new" className="btn btn-primary d-inline-flex align-items-center gap-2">
            <Plus size={16} />
            Create Issue
          </Link>
        }
      />

      <IssueFilters
        filters={filters}
        users={users}
        showAssigneeFilter={scope !== 'assigned'}
        onChange={handleFilterChange}
        onClear={handleClearFilters}
      />

      <div className="its-card">
        {loading ? (
          <LoadingSpinner label="Loading issues..." />
        ) : error ? (
          <div className="p-4 text-center">
            <p className="text-danger small mb-2">{error}</p>
            <button type="button" className="btn btn-sm btn-primary" onClick={loadIssues}>
              Retry
            </button>
          </div>
        ) : issues.length === 0 ? (
          <EmptyState
            title="No issues match your criteria"
            description="Try adjusting your search or filter selections, or create a new issue."
            action={
              <Link to="/issues/new" className="btn btn-sm btn-primary">
                Create Issue
              </Link>
            }
          />
        ) : (
          <>
            <IssueTable
              issues={issues}
              sortBy={sortBy}
              sortOrder={sortOrder}
              onSort={handleSort}
              onDeleteRequest={setIssueToDelete}
              onQuickStatusChange={allowQuickStatus ? handleQuickStatusChange : null}
            />
            <Pagination pagination={pagination} onPageChange={setPage} />
          </>
        )}
      </div>

      <ConfirmDialog
        isOpen={Boolean(issueToDelete)}
        onClose={() => setIssueToDelete(null)}
        onConfirm={handleConfirmDelete}
        title="Delete Issue"
        message={
          issueToDelete
            ? `Are you sure you want to permanently delete issue #${issueToDelete.id} ("${issueToDelete.title}")? All associated comments and history will also be removed.`
            : ''
        }
        confirmText="Delete Issue"
        confirmVariant="danger"
        loading={deleting}
      />
    </div>
  );
}
