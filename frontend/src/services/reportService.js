import api from './api';

export const reportService = {
  async getDashboardSummary() {
    const res = await api.get('/dashboard/summary');
    return res.data;
  },
  async getCircularityReport(params = {}) {
    const res = await api.get('/reports/circularity', { params });
    return res.data;
  },
  async exportCircularityCsv(params = {}) {
    const res = await api.get('/reports/circularity/export', {
      params,
      responseType: 'blob',
    });
    return res.data;
  },
  async getNotifications() {
    const res = await api.get('/notifications');
    return res.data;
  },
  async markAllNotificationsRead() {
    const res = await api.patch('/notifications/read-all');
    return res.data;
  },
};
