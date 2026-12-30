import api from './api';

export async function fetchIssues(params = {}) {
  const cleanParams = Object.fromEntries(
    Object.entries(params).filter(([, value]) => value !== '' && value !== null && value !== undefined)
  );
  const { data } = await api.get('/issues', { params: cleanParams });
  return data;
}

export async function fetchIssueById(id) {
  const { data } = await api.get(`/issues/${id}`);
  return data;
}

export async function createIssue(payload) {
  const { data } = await api.post('/issues', payload);
  return data;
}

export async function updateIssue(id, payload) {
  const { data } = await api.put(`/issues/${id}`, payload);
  return data;
}

export async function deleteIssue(id) {
  const { data } = await api.delete(`/issues/${id}`);
  return data;
}

export async function updateIssueStatus(id, status) {
  const { data } = await api.patch(`/issues/${id}/status`, { status });
  return data;
}

export async function assignIssue(id, assigned_to) {
  const { data } = await api.patch(`/issues/${id}/assign`, { assigned_to });
  return data;
}

export async function fetchIssueComments(id) {
  const { data } = await api.get(`/issues/${id}/comments`);
  return data;
}

export async function addIssueComment(id, comment_text) {
  const { data } = await api.post(`/issues/${id}/comments`, { comment_text });
  return data;
}
