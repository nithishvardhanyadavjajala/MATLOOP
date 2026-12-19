import api from './api';

export const authService = {
  async register(payload) {
    const { data } = await api.post('/auth/register', payload);
    return data;
  },
  async login(payload) {
    const { data } = await api.post('/auth/login', payload);
    return data;
  },
  async refresh(refreshToken) {
    const { data } = await api.post('/auth/refresh', { refreshToken });
    return data;
  },
  async logout(refreshToken) {
    const { data } = await api.post('/auth/logout', refreshToken ? { refreshToken } : {});
    return data;
  },
  async switchWorkspace(workspace) {
    const { data } = await api.post('/auth/switch-workspace', { workspace });
    return data;
  },
  async verifyEmail(token) {
    const { data } = await api.post('/auth/verify-email', { token });
    return data;
  },
  async resendVerification(email) {
    const payload = email ? { email } : {};
    const { data } = await api.post('/auth/resend-verification', payload);
    return data;
  },
  async updateLanguage(language) {
    const { data } = await api.patch('/auth/language', { language });
    return data;
  },
  async me() {
    const { data } = await api.get('/auth/me');
    return data;
  },
  async getProfile() {
    const { data } = await api.get('/profile');
    return data;
  },
  async updateProfile(payload) {
    const { data } = await api.put('/profile', payload);
    return data;
  },
};
