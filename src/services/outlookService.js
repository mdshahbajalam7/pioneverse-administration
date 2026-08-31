import api from '../lib/axios';

export const outlookService = {
  getAuthUrl: async () => {
    const response = await api.get('/outlook/auth-url');
    return response.data;
  },
  getStatus: async () => {
    const response = await api.get('/outlook/status');
    return response.data;
  },
  sync: async () => {
    const response = await api.post('/outlook/sync');
    return response.data;
  },
  disconnect: async () => {
    const response = await api.delete('/outlook/disconnect');
    return response.data;
  },
};
