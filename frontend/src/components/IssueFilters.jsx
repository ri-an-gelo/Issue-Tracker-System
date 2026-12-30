import { Search, X } from 'lucide-react';
import { CATEGORIES, PRIORITIES, STATUSES } from '../utils/constants';

export default function IssueFilters({
  filters,
  users = [],
  showAssigneeFilter = true,
  onChange,
  onClear,
}) {
  const hasActiveFilters = Boolean(
    filters.search ||
      filters.status ||
      filters.priority ||
      filters.category ||
      filters.assignee ||
      filters.dateFrom ||
      filters.dateTo
  );

  return (
    <div className="its-card p-3 mb-3">
      <div className="row g-2 align-items-end">
        <div className="col-12 col-md-4 col-xl-3">
          <label className="form-label mb-1">Search</label>
          <div className="position-relative">
            <Search
              size={15}
              className="text-muted position-absolute"
              style={{ left: 10, top: '50%', transform: 'translateY(-50%)' }}
            />
            <input
              type="search"
              className="form-control form-control-sm ps-4"
              placeholder="Title, description, or ID..."
              value={filters.search}
              onChange={(e) => onChange('search', e.target.value)}
            />
          </div>
        </div>

        <div className="col-6 col-md-4 col-xl-2">
          <label className="form-label mb-1">Status</label>
          <select
            className="form-select form-select-sm"
            value={filters.status}
            onChange={(e) => onChange('status', e.target.value)}
          >
            <option value="">All Statuses</option>
            {STATUSES.map((s) => (
              <option key={s} value={s}>
                {s}
              </option>
            ))}
          </select>
        </div>

        <div className="col-6 col-md-4 col-xl-2">
          <label className="form-label mb-1">Priority</label>
          <select
            className="form-select form-select-sm"
            value={filters.priority}
            onChange={(e) => onChange('priority', e.target.value)}
          >
            <option value="">All Priorities</option>
            {PRIORITIES.map((p) => (
              <option key={p} value={p}>
                {p}
              </option>
            ))}
          </select>
        </div>

        <div className="col-6 col-md-4 col-xl-2">
          <label className="form-label mb-1">Category</label>
          <select
            className="form-select form-select-sm"
            value={filters.category}
            onChange={(e) => onChange('category', e.target.value)}
          >
            <option value="">All Categories</option>
            {CATEGORIES.map((c) => (
              <option key={c} value={c}>
                {c}
              </option>
            ))}
          </select>
        </div>

        {showAssigneeFilter && (
          <div className="col-6 col-md-4 col-xl-3">
            <label className="form-label mb-1">Assigned To</label>
            <select
              className="form-select form-select-sm"
              value={filters.assignee}
              onChange={(e) => onChange('assignee', e.target.value)}
            >
              <option value="">Anyone</option>
              <option value="unassigned">Unassigned</option>
              {users.map((u) => (
                <option key={u.id} value={u.id}>
                  {u.name}
                </option>
              ))}
            </select>
          </div>
        )}

        <div className="col-6 col-md-4 col-xl-2">
          <label className="form-label mb-1">Created From</label>
          <input
            type="date"
            className="form-control form-control-sm"
            value={filters.dateFrom}
            onChange={(e) => onChange('dateFrom', e.target.value)}
          />
        </div>

        <div className="col-6 col-md-4 col-xl-2">
          <label className="form-label mb-1">Created To</label>
          <input
            type="date"
            className="form-control form-control-sm"
            value={filters.dateTo}
            onChange={(e) => onChange('dateTo', e.target.value)}
          />
        </div>

        {hasActiveFilters && (
          <div className="col-12 col-xl-auto ms-xl-auto">
            <button
              type="button"
              className="btn btn-sm btn-outline-secondary d-inline-flex align-items-center gap-1"
              onClick={onClear}
            >
              <X size={14} />
              Clear Filters
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
