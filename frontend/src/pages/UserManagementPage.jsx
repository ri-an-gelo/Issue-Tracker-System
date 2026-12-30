import { useState, useEffect, useCallback } from 'react';
import { Search, Eye, Pencil, Trash2 } from 'lucide-react';
import PageHeader from '../components/PageHeader';
import Pagination from '../components/Pagination';
import LoadingSpinner from '../components/LoadingSpinner';
import EmptyState from '../components/EmptyState';
import Modal from '../components/Modal';
import { RoleBadge } from '../components/Badges';
import { fetchUsers, updateUser, deleteUser, fetchAssignableUsers } from '../services/userService';
import { getErrorMessage } from '../services/api';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { formatDate, getInitials } from '../utils/formatters';

export default function UserManagementPage() {
  const { user: currentUser } = useAuth();
  const toast = useToast();

  const [users, setUsers] = useState([]);
  const [allUsers, setAllUsers] = useState([]);
  const [pagination, setPagination] = useState(null);
  const [search, setSearch] = useState('');
  const [roleFilter, setRoleFilter] = useState('');
  const [page, setPage] = useState(1);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  // View user modal
  const [viewingUser, setViewingUser] = useState(null);

  // Edit user modal
  const [editingUser, setEditingUser] = useState(null);
  const [editForm, setEditForm] = useState({ name: '', email: '', role: 'user' });
  const [savingEdit, setSavingEdit] = useState(false);

  // Delete user modal (with safe reassignment when user owns records)
  const [deletingUser, setDeletingUser] = useState(null);
  const [reassignTo, setReassignTo] = useState('');
  const [deleting, setDeleting] = useState(false);

  const loadUsers = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const [listRes, assignableRes] = await Promise.all([
        fetchUsers({ search, role: roleFilter, page, limit: 10 }),
        fetchAssignableUsers(),
      ]);
      setUsers(listRes.data.users);
      setPagination(listRes.data.pagination);
      setAllUsers(assignableRes.data.users);
    } catch (err) {
      setError(getErrorMessage(err, 'Failed to load users.'));
    } finally {
      setLoading(false);
    }
  }, [search, roleFilter, page]);

  useEffect(() => {
    const timer = setTimeout(loadUsers, 200);
    return () => clearTimeout(timer);
  }, [loadUsers]);

  const openEditModal = (u) => {
    setEditingUser(u);
    setEditForm({ name: u.name, email: u.email, role: u.role });
  };

  const handleSaveEdit = async (e) => {
    e.preventDefault();
    if (!editingUser) return;
    setSavingEdit(true);
    try {
      await updateUser(editingUser.id, editForm);
      toast.success('User account updated successfully.');
      setEditingUser(null);
      loadUsers();
    } catch (err) {
      toast.error(getErrorMessage(err, 'Failed to update user.'));
    } finally {
      setSavingEdit(false);
    }
  };

  const openDeleteModal = (u) => {
    setDeletingUser(u);
    setReassignTo(String(currentUser?.id || ''));
  };

  const handleConfirmDelete = async () => {
    if (!deletingUser) return;
    const hasRecords =
      Number(deletingUser.created_issues_count) > 0 ||
      Number(deletingUser.comments_count) > 0;

    setDeleting(true);
    try {
      await deleteUser(deletingUser.id, hasRecords ? Number(reassignTo) : null);
      toast.success('User account deleted safely.');
      setDeletingUser(null);
      loadUsers();
    } catch (err) {
      toast.error(getErrorMessage(err, 'Failed to delete user.'));
    } finally {
      setDeleting(false);
    }
  };

  const deleteCandidates = allUsers.filter((u) => u.id !== deletingUser?.id);
  const deletingHasRecords =
    deletingUser &&
    (Number(deletingUser.created_issues_count) > 0 || Number(deletingUser.comments_count) > 0);

  return (
    <div>
      <PageHeader
        title="User Management"
        description="Manage registered accounts, roles, and safe record ownership transfers."
      />

      <div className="its-card p-3 mb-3">
        <div className="row g-2 align-items-end">
          <div className="col-12 col-md-5 col-lg-4">
            <label className="form-label mb-1">Search Users</label>
            <div className="position-relative">
              <Search
                size={15}
                className="text-muted position-absolute"
                style={{ left: 10, top: '50%', transform: 'translateY(-50%)' }}
              />
              <input
                type="search"
                className="form-control form-control-sm ps-4"
                placeholder="Search by name or email..."
                value={search}
                onChange={(e) => {
                  setSearch(e.target.value);
                  setPage(1);
                }}
              />
            </div>
          </div>

          <div className="col-6 col-md-3 col-lg-2">
            <label className="form-label mb-1">Role</label>
            <select
              className="form-select form-select-sm"
              value={roleFilter}
              onChange={(e) => {
                setRoleFilter(e.target.value);
                setPage(1);
              }}
            >
              <option value="">All Roles</option>
              <option value="admin">Admin</option>
              <option value="user">User</option>
            </select>
          </div>
        </div>
      </div>

      <div className="its-card">
        {loading ? (
          <LoadingSpinner label="Loading users..." />
        ) : error ? (
          <div className="p-4 text-center">
            <p className="text-danger small mb-2">{error}</p>
            <button type="button" className="btn btn-sm btn-primary" onClick={loadUsers}>
              Retry
            </button>
          </div>
        ) : users.length === 0 ? (
          <EmptyState
            title="No users found"
            description="Try adjusting your search or role filter."
          />
        ) : (
          <>
            <div className="table-responsive">
              <table className="table its-table mb-0 align-middle">
                <thead>
                  <tr>
                    <th>ID</th>
                    <th>Name</th>
                    <th>Email</th>
                    <th>Role</th>
                    <th>Issues / Comments</th>
                    <th>Joined</th>
                    <th className="text-end">Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {users.map((u) => (
                    <tr key={u.id}>
                      <td className="font-monospace small text-muted">#{u.id}</td>
                      <td>
                        <div className="d-flex align-items-center gap-2">
                          <span className="avatar-circle" style={{ width: 30, height: 30, fontSize: '0.74rem' }}>
                            {getInitials(u.name)}
                          </span>
                          <span className="fw-medium text-dark">
                            {u.name}
                            {u.id === currentUser?.id && (
                              <span className="text-muted small ms-1">(You)</span>
                            )}
                          </span>
                        </div>
                      </td>
                      <td className="small text-secondary">{u.email}</td>
                      <td>
                        <RoleBadge role={u.role} />
                      </td>
                      <td className="small text-muted">
                        {u.created_issues_count} created · {u.assigned_issues_count} assigned · {u.comments_count} comments
                      </td>
                      <td className="small text-muted text-nowrap">{formatDate(u.created_at)}</td>
                      <td>
                        <div className="d-flex justify-content-end gap-1">
                          <button
                            type="button"
                            className="btn btn-sm btn-outline-secondary p-1 px-2"
                            title="View user profile"
                            onClick={() => setViewingUser(u)}
                          >
                            <Eye size={14} />
                          </button>
                          <button
                            type="button"
                            className="btn btn-sm btn-outline-secondary p-1 px-2"
                            title="Edit user"
                            onClick={() => openEditModal(u)}
                          >
                            <Pencil size={14} />
                          </button>
                          {u.id !== currentUser?.id && (
                            <button
                              type="button"
                              className="btn btn-sm btn-outline-danger p-1 px-2"
                              title="Delete user"
                              onClick={() => openDeleteModal(u)}
                            >
                              <Trash2 size={14} />
                            </button>
                          )}
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <Pagination pagination={pagination} onPageChange={setPage} />
          </>
        )}
      </div>

      {/* View User Modal */}
      <Modal
        isOpen={Boolean(viewingUser)}
        onClose={() => setViewingUser(null)}
        title="User Profile Summary"
        maxWidth={440}
        footer={
          <button
            type="button"
            className="btn btn-sm btn-outline-secondary"
            onClick={() => setViewingUser(null)}
          >
            Close
          </button>
        }
      >
        {viewingUser && (
          <div className="small">
            <div className="d-flex align-items-center gap-3 mb-3">
              <span className="avatar-circle" style={{ width: 46, height: 46, fontSize: '1rem' }}>
                {getInitials(viewingUser.name)}
              </span>
              <div>
                <div className="fw-bold text-dark fs-6">{viewingUser.name}</div>
                <div className="text-muted">{viewingUser.email}</div>
              </div>
            </div>
            <dl className="row mb-0 g-2">
              <dt className="col-5 text-muted fw-normal">User ID</dt>
              <dd className="col-7 mb-0 font-monospace">#{viewingUser.id}</dd>
              <dt className="col-5 text-muted fw-normal">Role</dt>
              <dd className="col-7 mb-0"><RoleBadge role={viewingUser.role} /></dd>
              <dt className="col-5 text-muted fw-normal">Created Issues</dt>
              <dd className="col-7 mb-0">{viewingUser.created_issues_count}</dd>
              <dt className="col-5 text-muted fw-normal">Assigned Issues</dt>
              <dd className="col-7 mb-0">{viewingUser.assigned_issues_count}</dd>
              <dt className="col-5 text-muted fw-normal">Comments</dt>
              <dd className="col-7 mb-0">{viewingUser.comments_count}</dd>
              <dt className="col-5 text-muted fw-normal">Joined</dt>
              <dd className="col-7 mb-0">{formatDate(viewingUser.created_at)}</dd>
            </dl>
          </div>
        )}
      </Modal>

      {/* Edit User Modal */}
      <Modal
        isOpen={Boolean(editingUser)}
        onClose={() => setEditingUser(null)}
        title="Edit User Account"
        maxWidth={460}
      >
        <form onSubmit={handleSaveEdit}>
          <div className="mb-3">
            <label className="form-label">Full Name</label>
            <input
              type="text"
              className="form-control"
              required
              value={editForm.name}
              onChange={(e) => setEditForm((prev) => ({ ...prev, name: e.target.value }))}
            />
          </div>
          <div className="mb-3">
            <label className="form-label">Email Address</label>
            <input
              type="email"
              className="form-control"
              required
              value={editForm.email}
              onChange={(e) => setEditForm((prev) => ({ ...prev, email: e.target.value }))}
            />
          </div>
          <div className="mb-4">
            <label className="form-label">Role</label>
            <select
              className="form-select"
              value={editForm.role}
              onChange={(e) => setEditForm((prev) => ({ ...prev, role: e.target.value }))}
            >
              <option value="user">User</option>
              <option value="admin">Admin</option>
            </select>
          </div>
          <div className="d-flex justify-content-end gap-2">
            <button
              type="button"
              className="btn btn-sm btn-outline-secondary"
              onClick={() => setEditingUser(null)}
              disabled={savingEdit}
            >
              Cancel
            </button>
            <button type="submit" className="btn btn-sm btn-primary" disabled={savingEdit}>
              {savingEdit ? 'Saving...' : 'Save Changes'}
            </button>
          </div>
        </form>
      </Modal>

      {/* Safe Delete User Modal */}
      <Modal
        isOpen={Boolean(deletingUser)}
        onClose={() => setDeletingUser(null)}
        title="Delete User Account"
        maxWidth={480}
        footer={
          <>
            <button
              type="button"
              className="btn btn-sm btn-outline-secondary"
              onClick={() => setDeletingUser(null)}
              disabled={deleting}
            >
              Cancel
            </button>
            <button
              type="button"
              className="btn btn-sm btn-danger"
              onClick={handleConfirmDelete}
              disabled={deleting || (deletingHasRecords && !reassignTo)}
            >
              {deleting ? 'Deleting...' : 'Delete Account'}
            </button>
          </>
        }
      >
        {deletingUser && (
          <div className="small">
            <p className="text-secondary">
              You are about to delete <strong>{deletingUser.name}</strong> ({deletingUser.email}).
            </p>
            {deletingHasRecords ? (
              <div className="p-3 rounded border bg-light">
                <p className="fw-semibold text-dark mb-2">Safe Record Reassignment Required</p>
                <p className="text-muted mb-2">
                  This user owns {deletingUser.created_issues_count} issue(s) and{' '}
                  {deletingUser.comments_count} comment(s). Choose another account to transfer
                  ownership before deleting:
                </p>
                <select
                  className="form-select form-select-sm"
                  value={reassignTo}
                  onChange={(e) => setReassignTo(e.target.value)}
                >
                  <option value="">Select target user...</option>
                  {deleteCandidates.map((candidate) => (
                    <option key={candidate.id} value={candidate.id}>
                      {candidate.name} ({candidate.role})
                    </option>
                  ))}
                </select>
              </div>
            ) : (
              <p className="text-muted mb-0">
                Any issues assigned to this user will be marked as Unassigned.
              </p>
            )}
          </div>
        )}
      </Modal>
    </div>
  );
}
