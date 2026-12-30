export const CATEGORIES = ['Bug', 'Feature Request', 'Improvement', 'Other'];

export const PRIORITIES = ['Low', 'Medium', 'High', 'Critical'];

export const STATUSES = ['Open', 'In Progress', 'Closed'];

export const ROLES = ['admin', 'user'];

export const STATUS_COLORS = {
  Open: { bg: '#eff6ff', color: '#1d4ed8', chart: '#3b82f6' },
  'In Progress': { bg: '#fffbeb', color: '#b45309', chart: '#f59e0b' },
  Closed: { bg: '#ecfdf5', color: '#047857', chart: '#10b981' },
};

export const PRIORITY_COLORS = {
  Low: { bg: '#f1f5f9', color: '#475569', chart: '#94a3b8' },
  Medium: { bg: '#eef2ff', color: '#4338ca', chart: '#6366f1' },
  High: { bg: '#fff7ed', color: '#c2410c', chart: '#f97316' },
  Critical: { bg: '#fef2f2', color: '#b91c1c', chart: '#ef4444' },
};

export const CATEGORY_COLORS = {
  Bug: { bg: '#fef2f2', color: '#b91c1c' },
  'Feature Request': { bg: '#eef2ff', color: '#4338ca' },
  Improvement: { bg: '#ecfeff', color: '#0e7490' },
  Other: { bg: '#f1f5f9', color: '#475569' },
};
