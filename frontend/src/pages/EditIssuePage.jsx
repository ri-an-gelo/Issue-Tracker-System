import { useEffect, useState } from 'react';
import { useNavigate, useParams, Link } from 'react-router-dom';
import PageHeader from '../components/PageHeader';
import IssueForm from '../components/IssueForm';
import LoadingSpinner from '../components/LoadingSpinner';
import { fetchIssueById, updateIssue } from '../services/issueService';
import { fetchAssignableUsers } from '../services/userService';
import { getErrorMessage } from '../services/api';
import { useToast } from '../context/ToastContext';

export default function EditIssuePage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const toast = useToast();

  const [issue, setIssue] = useState(null);
  const [users, setUsers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    let active = true;
    async function load() {
      setLoading(true);
      setError('');
      try {
        const [issueRes, usersRes] = await Promise.all([
          fetchIssueById(id),
          fetchAssignableUsers(),
        ]);
        if (!active) return;
        if (!issueRes.data.permissions.canEdit) {
          setError('You do not have permission to edit this issue.');
        } else {
          setIssue(issueRes.data.issue);
        }
        setUsers(usersRes.data.users);
      } catch (err) {
        if (!active) return;
        setError(getErrorMessage(err, 'Failed to load issue.'));
      } finally {
        if (active) setLoading(false);
      }
    }
    load();
    return () => {
      active = false;
    };
  }, [id]);

  const handleSubmit = async (payload) => {
    setSubmitting(true);
    try {
      await updateIssue(id, payload);
      toast.success(`Issue #${id} updated successfully.`);
      navigate(`/issues/${id}`);
    } catch (err) {
      toast.error(getErrorMessage(err, 'Failed to update issue.'));
    } finally {
      setSubmitting(false);
    }
  };

  if (loading) return <LoadingSpinner label="Loading issue details..." />;

  if (error) {
    return (
      <div className="its-card p-4 text-center">
        <p className="text-danger mb-3">{error}</p>
        <Link to="/issues" className="btn btn-sm btn-outline-secondary">
          Back to Issues
        </Link>
      </div>
    );
  }

  return (
    <div style={{ maxWidth: 820 }}>
      <PageHeader
        title={`Edit Issue #${issue.id}`}
        description="Update permitted fields. All changes are recorded automatically in issue history."
      />
      <div className="its-card p-3 p-md-4">
        <IssueForm
          initialValues={issue}
          users={users}
          isEdit
          submitting={submitting}
          onSubmit={handleSubmit}
          onCancel={() => navigate(`/issues/${issue.id}`)}
        />
      </div>
    </div>
  );
}
