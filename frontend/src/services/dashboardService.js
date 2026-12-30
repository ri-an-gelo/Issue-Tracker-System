import api from './api';

export async function fetchDashboardStats() {
  const { data } = await api.get('/dashboard/stats');
  return data;
}

export async function fetchRecentIssues(limit = 5) {
  const { data } = await api.get('/dashboard/recent-issues', { params: { limit } });
  return data;
}
