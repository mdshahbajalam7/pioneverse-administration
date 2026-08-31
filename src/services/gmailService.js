import api from '../lib/axios';

export const gmailService = {
  getAuthUrl: async () => {
    const response = await api.get('/gmail/auth-url');
    return response.data;
  },
  getStatus: async () => {
    const response = await api.get('/gmail/status');
    return response.data;
  },
  sync: async () => {
    const response = await api.post('/gmail/sync');
    return response.data;
  },
  disconnect: async () => {
    const response = await api.delete('/gmail/disconnect');
    return response.data;
  }
};
