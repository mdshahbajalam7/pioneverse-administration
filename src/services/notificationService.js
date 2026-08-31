import api from '../lib/axios';

export const notificationService = {
  getNotifications: async (params = {}) => {
    const response = await api.get('/notifications', { params });
    return response.data;
  },
  markAsRead: async (id) => {
    const response = await api.patch(`/notifications/${id}/read`);
    return response.data;
  },
  markAllRead: async () => {
    const response = await api.patch('/notifications/mark-all-read');
    return response.data;
  },
  triggerReminders: async () => {
    const response = await api.post('/notifications/trigger-reminders');
    return response.data;
  },
  sendTest: async ({ roles, type }) => {
    const response = await api.post('/notifications/send-test', { roles, type });
    return response.data;
  },
  getHealth: async () => {
    const response = await api.get('/notifications/health');
    return response.data;
  },
};
