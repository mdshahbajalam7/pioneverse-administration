import api from '../lib/axios';

export const configService = {
  getConfig: async () => {
    const response = await api.get('/config');
    return response.data;
  },
  updateConfig: async (updates) => {
    const response = await api.patch('/config', updates);
    return response.data;
  },
  getSystemHealth: async () => {
    const response = await api.get('/config/health');
    return response.data;
  },
};
