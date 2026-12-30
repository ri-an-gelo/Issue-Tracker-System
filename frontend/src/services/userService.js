import api from './api';

export async function fetchAssignableUsers() {
  const { data } = await api.get('/users/assignable');
  return data;
}

export async function fetchUsers(params = {}) {
  const cleanParams = Object.fromEntries(
    Object.entries(params).filter(([, value]) => value !== '' && value !== null && value !== undefined)
  );
  const { data } = await api.get('/users', { params: cleanParams });
  return data;
}

export async function fetchUserById(id) {
  const { data } = await api.get(`/users/${id}`);
  return data;
}

export async function updateUser(id, payload) {
  const { data } = await api.put(`/users/${id}`, payload);
  return data;
}

export async function deleteUser(id, reassignTo = null) {
  const params = reassignTo ? { reassignTo } : {};
  const { data } = await api.delete(`/users/${id}`, { params });
  return data;
}
