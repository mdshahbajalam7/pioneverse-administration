import api from '../lib/axios';

export const dashboardService = {
  getSummary: async () => {
    const response = await api.get('/dashboard/summary');
    return response.data;
  },
  getByTeam: async () => {
    const response = await api.get('/dashboard/by-team');
    return response.data;
  },
  getByGroupHead: async () => {
    const response = await api.get('/dashboard/by-group-head');
    return response.data;
  },
  getGroupPerformance: async () => {
    const response = await api.get('/dashboard/group-performance');
    return response.data;
  },
  getGroupBreakdown: async (groupHead) => {
    const response = await api.get('/dashboard/group-breakdown', { params: { groupHead } });
    return response.data;
  },
  getByClient: async () => {
    const response = await api.get('/dashboard/by-client');
    return response.data;
  },
  getUpcoming: async (days = 7) => {
    const response = await api.get(`/dashboard/upcoming?days=${days}`);
    return response.data;
  },
  // Pass { page, limit } to paginate; omit both to get the full list.
  getOverdue: async ({ page, limit } = {}) => {
    const params = {};
    if (page !== undefined) params.page = page;
    if (limit !== undefined) params.limit = limit;
    const response = await api.get('/dashboard/overdue', { params });
    return response.data;
  },
  getTrends: async (months = 3) => {
    const response = await api.get(`/dashboard/trends?months=${months}`);
    return response.data;
  }
};
