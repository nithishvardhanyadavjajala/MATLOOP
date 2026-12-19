import api from './api';

export const exchangeService = {
  async createRequest(listingId, payload) {
    const { data } = await api.post(`/material-listings/${listingId}/requests`, payload);
    return data;
  },
  async getRequests() {
    const { data } = await api.get('/exchange-requests');
    return data;
  },
  async getRequestById(id) {
    const { data } = await api.get(`/exchange-requests/${id}`);
    return data;
  },
  async actOnRequest(requestId, payload) {
    const { data } = await api.patch(`/exchange-requests/${requestId}`, payload);
    return data;
  },
  async getExchanges() {
    const { data } = await api.get('/exchanges');
    return data;
  },
  async scheduleCollection(exchangeId, payload) {
    const { data } = await api.post(`/exchanges/${exchangeId}/schedule`, payload);
    return data;
  },
  async confirmHandover(exchangeId, payload) {
    const { data } = await api.post(`/exchanges/${exchangeId}/handover`, payload);
    return data;
  },
  async uploadProof(exchangeId, file) {
    const formData = new FormData();
    formData.append('file', file);
    const { data } = await api.post(`/exchanges/${exchangeId}/proof-upload`, formData, {
      headers: { 'Content-Type': 'multipart/form-data' },
    });
    return data;
  },
  async raiseDispute(exchangeId, payload) {
    const { data } = await api.post(`/exchanges/${exchangeId}/dispute`, payload);
    return data;
  },
  async respondToDispute(exchangeId, payload) {
    const { data } = await api.post(`/exchanges/${exchangeId}/dispute-respond`, payload);
    return data;
  },
  async cancelExchange(exchangeId, reason) {
    const { data } = await api.post(`/exchanges/${exchangeId}/cancel`, { reason });
    return data;
  },
  async verifyExchange(exchangeId, payload) {
    const { data } = await api.post(`/exchanges/${exchangeId}/verify`, payload);
    return data;
  },
  async getFlags(status) {
    const { data } = await api.get('/flags', { params: status ? { status } : {} });
    return data;
  },
  async reviewFlag(flagId, payload) {
    const { data } = await api.patch(`/flags/${flagId}/review`, payload);
    return data;
  },

  // Direct Material-for-Material Exchanges
  async getDirectExchanges() {
    const { data } = await api.get('/direct-exchanges');
    return data;
  },
  async proposeDirectExchange(payload) {
    const { data } = await api.post('/direct-exchanges', payload);
    return data;
  },
  async actOnDirectExchange(id, payload) {
    const { data } = await api.patch(`/direct-exchanges/${id}/action`, payload);
    return data;
  },
  async verifyDirectExchange(id, payload) {
    const { data } = await api.post(`/direct-exchanges/${id}/verify`, payload);
    return data;
  },

  // Delivery Tracking & 6-Digit Handover OTP
  async getTracking(exchangeId) {
    const { data } = await api.get(`/exchanges/${exchangeId}/tracking`);
    return data;
  },
  async updateTracking(exchangeId, payload) {
    const { data } = await api.post(`/exchanges/${exchangeId}/tracking`, payload);
    return data;
  },
  async rollbackTracking(exchangeId, notes) {
    const { data } = await api.post(`/exchanges/${exchangeId}/tracking/rollback`, notes ? { notes } : {});
    return data;
  },
  async generateDeliveryOtp(exchangeId) {
    const { data } = await api.post(`/exchanges/${exchangeId}/otp/generate`);
    return data;
  },
  async verifyDeliveryOtp(exchangeId, otp) {
    const { data } = await api.post(`/exchanges/${exchangeId}/otp/verify`, { otp });
    return data;
  },

  // Optional Stripe Test Mode Payments
  async getPaymentConfig() {
    const { data } = await api.get('/payments/config');
    return data;
  },
  async createPaymentIntent(exchangeId, amount) {
    const { data } = await api.post(`/payments/exchanges/${exchangeId}/intent`, amount ? { amount } : {});
    return data;
  },
  async getExchangePayments(exchangeId) {
    const { data } = await api.get(`/payments/exchanges/${exchangeId}`);
    return data;
  },
  async verifyPaymentIntent(paymentIntentId) {
    const { data } = await api.post(`/payments/verify/${paymentIntentId}`);
    return data;
  },

  // Verifier Health, SMTP Test & Audit
  async getVerifierHealth(probeSmtp = false) {
    const { data } = await api.get('/verifier/health', { params: probeSmtp ? { probeSmtp: true } : {} });
    return data;
  },
  async testVerifierSmtp(recipientEmail) {
    const { data } = await api.post('/verifier/email/test', recipientEmail ? { recipientEmail } : {});
    return data;
  },
  async getVerifierAuditHistory(params = {}) {
    const clean = {};
    Object.entries(params).forEach(([k, v]) => {
      if (v !== '' && v !== null && v !== undefined) clean[k] = v;
    });
    const { data } = await api.get('/verifier/audit-history', { params: clean });
    return data;
  },
  async intimateSupplier(exchangeId, payload) {
    const { data } = await api.post(`/verifier/exchanges/${exchangeId}/intimate`, payload);
    return data;
  },
  async issueManagementRefund(exchangeId, notes) {
    const { data } = await api.post(`/verifier/exchanges/${exchangeId}/management-refund`, { notes });
    return data;
  },
  async runDisputeSla() {
    const { data } = await api.post('/verifier/disputes/run-sla');
    return data;
  },
};
