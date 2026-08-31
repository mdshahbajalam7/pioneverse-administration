import api from '../lib/axios';

export const taskService = {
  getTasks: async ({ page = 1, limit = 20, status, projectName, assignedUser, groupHead, groupScope, scope, unassigned } = {}) => {
    const params = { page, limit };
    if (scope)        params.scope        = scope;
    if (status)       params.status       = status;
    if (projectName)  params.projectName  = projectName;
    // assignedUser narrows to tasks where this user is one of the assignees.
    if (assignedUser) params.assignedUser = assignedUser;
    if (groupHead)    params.groupHead    = groupHead;
    // groupScope narrows to a group head's whole team (head + leads + engineers).
    if (groupScope)   params.groupScope   = groupScope;
    // unassigned = tasks with no group head and no assignees (admin-only).
    if (unassigned)   params.unassigned   = 'true';
    const r = await api.get('/tasks', { params });
    return r.data;
  },

  updateStatus: async (id, status) => {
    const r = await api.patch(`/tasks/${id}`, { status });
    return r.data;
  },

  updateTask: async (id, updates) => {
    const r = await api.patch(`/tasks/${id}`, updates);
    return r.data;
  },

  deleteTask: async (id) => {
    const r = await api.delete(`/tasks/${id}`);
    return r.data;
  },

  getDistinctProjects: async () => {
    const r = await api.get('/tasks/projects');
    return r.data?.data || [];
  },

  getEmailBody: async (id) => {
    const r = await api.get(`/tasks/${id}/email-body`);
    return r.data;
  },
};
