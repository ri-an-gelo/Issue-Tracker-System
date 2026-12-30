import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import PageHeader from '../components/PageHeader';
import IssueForm from '../components/IssueForm';
import { createIssue } from '../services/issueService';
import { fetchAssignableUsers } from '../services/userService';
import { getErrorMessage } from '../services/api';
import { useToast } from '../context/ToastContext';

export default function CreateIssuePage() {
  const navigate = useNavigate();
  const toast = useToast();
  const [users, setUsers] = useState([]);
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    fetchAssignableUsers()
      .then((res) => setUsers(res.data.users))
      .catch(() => setUsers([]));
  }, []);

  const handleSubmit = async (payload) => {
    setSubmitting(true);
    try {
      const res = await createIssue(payload);
      toast.success(`Issue #${res.data.issue.id} created successfully.`);
      navigate(`/issues/${res.data.issue.id}`);
    } catch (err) {
      toast.error(getErrorMessage(err, 'Failed to create issue.'));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div style={{ maxWidth: 820 }}>
      <PageHeader
        title="Create New Issue"
        description="New issues start with status Open and are immediately tracked in the activity log."
      />
      <div className="its-card p-3 p-md-4">
        <IssueForm
          users={users}
          isEdit={false}
          submitting={submitting}
          onSubmit={handleSubmit}
          onCancel={() => navigate(-1)}
        />
      </div>
    </div>
  );
}
