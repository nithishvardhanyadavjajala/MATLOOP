import api from './api';

export const reportService = {
  async getDashboardSummary() {
    const { data } = await api.get('/dashboard/summary');
    return data;
  },
  async getCircularityReport({ startDate, endDate, category, status } = {}) {
    const params = {};
    if (startDate) params.startDate = startDate;
    if (endDate) params.endDate = endDate;
    if (category) params.category = category;
    if (status) params.status = status;
    const { data } = await api.get('/reports/circularity', { params });
    return data;
  },
  async exportCircularityCsv({ startDate, endDate, category } = {}) {
    const params = {};
    if (startDate) params.startDate = startDate;
    if (endDate) params.endDate = endDate;
    if (category) params.category = category;
    const { data } = await api.get('/reports/circularity/export', {
      params,
      responseType: 'blob',
    });
    return data;
  },
  async exportCircularityPdf({ startDate, endDate, category, status } = {}) {
    const params = {};
    if (startDate) params.startDate = startDate;
    if (endDate) params.endDate = endDate;
    if (category) params.category = category;
    if (status) params.status = status;
    const { data } = await api.get('/reports/circularity/export/pdf', {
      params,
      responseType: 'blob',
    });
    return data;
  },
  async getNotifications(type) {
    const params = type && type !== 'ALL' ? { type } : {};
    const { data } = await api.get('/notifications', { params });
    return data;
  },
  async getNotificationsPaged({ type, page = 0, size = 20 } = {}) {
    const params = { page, size };
    if (type && type !== 'ALL') params.type = type;
    const { data } = await api.get('/notifications/paged', { params });
    return data;
  },
  async getUnreadCount() {
    const { data } = await api.get('/notifications/unread-count');
    return data;
  },
  async markNotificationRead(id) {
    const { data } = await api.patch(`/notifications/${id}/read`);
    return data;
  },
  async markAllNotificationsRead() {
    const { data } = await api.patch('/notifications/read-all');
    return data;
  },
  async deleteNotification(id) {
    const { data } = await api.delete(`/notifications/${id}`);
    return data;
  },
};
