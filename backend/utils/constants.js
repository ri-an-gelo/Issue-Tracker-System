const ROLES = ['admin', 'user'];

const CATEGORIES = ['Bug', 'Feature Request', 'Improvement', 'Other'];

const PRIORITIES = ['Low', 'Medium', 'High', 'Critical'];

const STATUSES = ['Open', 'In Progress', 'Closed'];

// Allowlist of sortable columns mapped strictly to safe SQL expressions
const ISSUE_SORT_COLUMNS = {
  id: 'i.id',
  title: 'i.title',
  category: 'i.category',
  priority: "FIELD(i.priority, 'Low', 'Medium', 'High', 'Critical')",
  status: "FIELD(i.status, 'Open', 'In Progress', 'Closed')",
  created_at: 'i.created_at',
  updated_at: 'i.updated_at',
};

const USER_SORT_COLUMNS = {
  id: 'u.id',
  name: 'u.name',
  email: 'u.email',
  role: 'u.role',
  created_at: 'u.created_at',
};

const AUTH_COOKIE_NAME = 'token';

module.exports = {
  ROLES,
  CATEGORIES,
  PRIORITIES,
  STATUSES,
  ISSUE_SORT_COLUMNS,
  USER_SORT_COLUMNS,
  AUTH_COOKIE_NAME,
};
