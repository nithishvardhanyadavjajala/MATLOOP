import api from './api';

export const exchangeService = {
  async createRequest(listingId, payload) {
    const res = await api.post(`/material-listings/${listingId}/requests`, payload);
    return res.data;
  },
  async getRequests() {
    const res = await api.get('/exchange-requests');
    return res.data;
  },
  async actOnRequest(requestId, payload) {
    const res = await api.patch(`/exchange-requests/${requestId}`, payload);
    return res.data;
  },
  async getExchanges() {
    const res = await api.get('/exchanges');
    return res.data;
  },
  async scheduleCollection(exchangeId, payload) {
    const res = await api.post(`/exchanges/${exchangeId}/schedule`, payload);
    return res.data;
  },
  async confirmHandover(exchangeId, payload) {
    const res = await api.post(`/exchanges/${exchangeId}/handover`, payload);
    return res.data;
  },
  async uploadProof(exchangeId, file) {
    const fd = new FormData();
    fd.append('file', file);
    const res = await api.post(`/exchanges/${exchangeId}/proof-upload`, fd, {
      headers: { 'Content-Type': 'multipart/form-data' },
    });
    return res.data;
  },
  async raiseDispute(exchangeId, payload) {
    const res = await api.post(`/exchanges/${exchangeId}/dispute`, payload);
    return res.data;
  },
  async verifyExchange(exchangeId, payload) {
    const res = await api.post(`/exchanges/${exchangeId}/verify`, payload);
    return res.data;
  },
  async getFlags(status) {
    const res = await api.get('/flags', { params: status ? { status } : {} });
    return res.data;
  },
  async reviewFlag(flagId, payload) {
    const res = await api.patch(`/flags/${flagId}/review`, payload);
    return res.data;
  },
};
