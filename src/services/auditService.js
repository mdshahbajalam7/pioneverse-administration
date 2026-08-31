import api from '../lib/axios';

export const auditService = {
  getLogs: async ({ search, action, role, page = 1, limit = 20 } = {}) => {
    const params = { page, limit };
    if (search) params.search = search;
    if (action) params.action = action;
    if (role)   params.role   = role;
    const r = await api.get('/audit', { params });
    return r.data;
  },
};
