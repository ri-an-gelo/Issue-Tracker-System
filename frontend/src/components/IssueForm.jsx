import { useState } from 'react';
import { CATEGORIES, PRIORITIES, STATUSES } from '../utils/constants';
import { useAuth } from '../context/AuthContext';

export default function IssueForm({
  initialValues = {},
  users = [],
  isEdit = false,
  submitting = false,
  onSubmit,
  onCancel,
}) {
  const { isAdmin } = useAuth();
  const [form, setForm] = useState({
    title: initialValues.title || '',
    description: initialValues.description || '',
    category: initialValues.category || 'Bug',
    priority: initialValues.priority || 'Medium',
    status: initialValues.status || 'Open',
    assigned_to: initialValues.assigned_to ? String(initialValues.assigned_to) : '',
  });
  const [errors, setErrors] = useState({});

  const validate = () => {
    const nextErrors = {};
    if (!form.title.trim()) {
      nextErrors.title = 'Title is required.';
    } else if (form.title.trim().length < 3) {
      nextErrors.title = 'Title must be at least 3 characters.';
    } else if (form.title.trim().length > 200) {
      nextErrors.title = 'Title must not exceed 200 characters.';
    }

    if (!form.description.trim()) {
      nextErrors.description = 'Description is required.';
    } else if (form.description.trim().length < 5) {
      nextErrors.description = 'Description must be at least 5 characters.';
    }

    setErrors(nextErrors);
    return Object.keys(nextErrors).length === 0;
  };

  const handleChange = (field, value) => {
    setForm((prev) => ({ ...prev, [field]: value }));
    if (errors[field]) {
      setErrors((prev) => ({ ...prev, [field]: null }));
    }
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    if (!validate()) return;

    const payload = {
      title: form.title.trim(),
      description: form.description.trim(),
      category: form.category,
      priority: form.priority,
    };

    if (isEdit) {
      payload.status = form.status;
    }

    if (!isEdit || isAdmin) {
      payload.assigned_to = form.assigned_to ? Number(form.assigned_to) : null;
    }

    onSubmit(payload);
  };

  return (
    <form onSubmit={handleSubmit} noValidate>
      <div className="mb-3">
        <label htmlFor="issue-title" className="form-label">
          Title <span className="text-danger">*</span>
        </label>
        <input
          id="issue-title"
          type="text"
          className={`form-control ${errors.title ? 'is-invalid' : ''}`}
          placeholder="Concise summary of the issue"
          value={form.title}
          onChange={(e) => handleChange('title', e.target.value)}
          maxLength={200}
        />
        {errors.title && <div className="invalid-feedback">{errors.title}</div>}
      </div>

      <div className="mb-3">
        <label htmlFor="issue-description" className="form-label">
          Description <span className="text-danger">*</span>
        </label>
        <textarea
          id="issue-description"
          rows={5}
          className={`form-control ${errors.description ? 'is-invalid' : ''}`}
          placeholder="Provide steps to reproduce, expected behavior, or context..."
          value={form.description}
          onChange={(e) => handleChange('description', e.target.value)}
        />
        {errors.description && <div className="invalid-feedback">{errors.description}</div>}
      </div>

      <div className="row g-3 mb-4">
        <div className="col-12 col-md-4">
          <label htmlFor="issue-category" className="form-label">
            Category
          </label>
          <select
            id="issue-category"
            className="form-select"
            value={form.category}
            onChange={(e) => handleChange('category', e.target.value)}
          >
            {CATEGORIES.map((c) => (
              <option key={c} value={c}>
                {c}
              </option>
            ))}
          </select>
        </div>

        <div className="col-12 col-md-4">
          <label htmlFor="issue-priority" className="form-label">
            Priority
          </label>
          <select
            id="issue-priority"
            className="form-select"
            value={form.priority}
            onChange={(e) => handleChange('priority', e.target.value)}
          >
            {PRIORITIES.map((p) => (
              <option key={p} value={p}>
                {p}
              </option>
            ))}
          </select>
        </div>

        {isEdit && (
          <div className="col-12 col-md-4">
            <label htmlFor="issue-status" className="form-label">
              Status
            </label>
            <select
              id="issue-status"
              className="form-select"
              value={form.status}
              onChange={(e) => handleChange('status', e.target.value)}
            >
              {STATUSES.map((s) => (
                <option key={s} value={s}>
                  {s}
                </option>
              ))}
            </select>
          </div>
        )}

        {(!isEdit || isAdmin) && (
          <div className="col-12 col-md-6">
            <label htmlFor="issue-assignee" className="form-label">
              Assign To
            </label>
            <select
              id="issue-assignee"
              className="form-select"
              value={form.assigned_to}
              onChange={(e) => handleChange('assigned_to', e.target.value)}
            >
              <option value="">Unassigned</option>
              {users.map((u) => (
                <option key={u.id} value={u.id}>
                  {u.name} ({u.role})
                </option>
              ))}
            </select>
          </div>
        )}
      </div>

      <div className="d-flex justify-content-end gap-2 pt-2 border-top">
        <button
          type="button"
          className="btn btn-outline-secondary"
          onClick={onCancel}
          disabled={submitting}
        >
          Cancel
        </button>
        <button type="submit" className="btn btn-primary" disabled={submitting}>
          {submitting ? (
            <>
              <span className="spinner-border spinner-border-sm me-2" role="status" />
              Saving...
            </>
          ) : isEdit ? (
            'Save Changes'
          ) : (
            'Create Issue'
          )}
        </button>
      </div>
    </form>
  );
}
