export function formatDate(dateString) {
  if (!dateString) return '—';
  const date = new Date(dateString);
  if (Number.isNaN(date.getTime())) return '—';
  return date.toLocaleDateString('en-US', {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
  });
}

export function formatDateTime(dateString) {
  if (!dateString) return '—';
  const date = new Date(dateString);
  if (Number.isNaN(date.getTime())) return '—';
  return date.toLocaleString('en-US', {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
}

export function getInitials(name = '') {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (!parts.length) return '?';
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase();
}

export function formatActionLabel(actionType = '') {
  const labels = {
    CREATED: 'Issue created',
    STATUS_CHANGED: 'Status changed',
    ASSIGNED: 'Assigned',
    REASSIGNED: 'Reassigned',
    TITLE_UPDATED: 'Title updated',
    DESCRIPTION_UPDATED: 'Description updated',
    CATEGORY_UPDATED: 'Category updated',
    PRIORITY_UPDATED: 'Priority updated',
    COMMENT_ADDED: 'Comment added',
  };
  return labels[actionType] || actionType.replace(/_/g, ' ');
}
