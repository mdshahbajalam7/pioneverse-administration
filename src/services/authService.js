import api from '../lib/axios';

export const authService = {
  login: async (email, password) => {
    const response = await api.post('/auth/login', { email, password });
    return response.data;
  },
  requestMagicLink: async (email) => {
    const response = await api.post('/auth/request-link', { email });
    return response.data;
  },
  verifyMagicLink: async (token) => {
    const response = await api.get(`/auth/verify?token=${token}`);
    return response.data;
  },
  getMe: async () => {
    const response = await api.get('/auth/me');
    return response.data;
  },
  setPassword: async (password) => {
    const response = await api.post('/auth/set-password', { password });
    return response.data;
  },
  logout: async () => {
    const response = await api.post('/auth/logout');
    return response.data;
  }
};
