import { STATUS_COLORS, PRIORITY_COLORS, CATEGORY_COLORS } from '../utils/constants';

export function StatusBadge({ status }) {
  const palette = STATUS_COLORS[status] || { bg: '#f1f5f9', color: '#475569' };
  return (
    <span
      className="its-badge"
      style={{ backgroundColor: palette.bg, color: palette.color }}
    >
      <span className="its-badge-dot" />
      {status}
    </span>
  );
}

export function PriorityBadge({ priority }) {
  const palette = PRIORITY_COLORS[priority] || { bg: '#f1f5f9', color: '#475569' };
  return (
    <span
      className="its-badge"
      style={{ backgroundColor: palette.bg, color: palette.color }}
    >
      {priority}
    </span>
  );
}

export function CategoryBadge({ category }) {
  const palette = CATEGORY_COLORS[category] || { bg: '#f1f5f9', color: '#475569' };
  return (
    <span
      className="its-badge"
      style={{ backgroundColor: palette.bg, color: palette.color }}
    >
      {category}
    </span>
  );
}

export function RoleBadge({ role }) {
  const isAdmin = role === 'admin';
  return (
    <span
      className="its-badge text-capitalize"
      style={{
        backgroundColor: isAdmin ? '#eef2ff' : '#f1f5f9',
        color: isAdmin ? '#4338ca' : '#475569',
      }}
    >
      {role}
    </span>
  );
}
