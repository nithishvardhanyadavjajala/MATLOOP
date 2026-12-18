import api from './api';

export const authService = {
  async login(payload) {
    const res = await api.post('/auth/login', payload);
    return res.data;
  },
  async register(payload) {
    const res = await api.post('/auth/register', payload);
    return res.data;
  },
  async me() {
    const res = await api.get('/auth/me');
    return res.data;
  },
  async getProfile() {
    const res = await api.get('/profile');
    return res.data;
  },
  async updateProfile(payload) {
    const res = await api.put('/profile', payload);
    return res.data;
  },
};
