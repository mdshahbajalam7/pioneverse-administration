import api from '../lib/axios';

export const userService = {
  getUsers: async (params = {}) => {
    const response = await api.get('/users', { params });
    return response.data;
  },

  getUser: async (id) => {
    const response = await api.get(`/users/${id}`);
    return response.data;
  },

  inviteUser: async ({ name, email, role, reportsTo, department }) => {
    const response = await api.post('/users/invite', { name, email, role, reportsTo, department });
    return response.data;
  },

  updateUser: async (id, updates) => {
    const response = await api.patch(`/users/${id}`, updates);
    return response.data;
  },

  resetPassword: async (id, password) => {
    const response = await api.patch(`/users/${id}/password`, { password });
    return response.data;
  },

  deactivateUser: async (id) => {
    const response = await api.delete(`/users/${id}`);
    return response.data;
  },

  resendInvite: async (id) => {
    const response = await api.post(`/users/${id}/resend-invite`);
    return response.data;
  },
};
