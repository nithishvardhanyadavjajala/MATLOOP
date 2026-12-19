import axios from 'axios';
import i18n from '../i18n';

const API_BASE_URL = import.meta.env.VITE_API_BASE_URL || '/api';

const api = axios.create({
  baseURL: API_BASE_URL,
  timeout: 15000,
});

api.interceptors.request.use((config) => {
  const token = localStorage.getItem('matloop_token') || localStorage.getItem('reloop_token');
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  const lang = localStorage.getItem('matloop_lang') || 'en';
  config.headers['Accept-Language'] = lang;
  return config;
});

let refreshPromise = null;

api.interceptors.response.use(
  (response) => response,
  async (error) => {
    const original = error.config;
    const status = error.response?.status;
    const isAuthCall = original?.url?.includes('/auth/login') || original?.url?.includes('/auth/refresh');

    if (status === 401 && !original?._retry && !isAuthCall) {
      const refreshToken = localStorage.getItem('matloop_refresh_token');
      if (refreshToken) {
        original._retry = true;
        try {
          if (!refreshPromise) {
            refreshPromise = axios
              .post(`${API_BASE_URL}/auth/refresh`, { refreshToken })
              .finally(() => {
                refreshPromise = null;
              });
          }
          const res = await refreshPromise;
          localStorage.setItem('matloop_token', res.data.token);
          if (res.data.refreshToken) {
            localStorage.setItem('matloop_refresh_token', res.data.refreshToken);
          }
          localStorage.setItem('matloop_user', JSON.stringify(res.data.user));
          original.headers.Authorization = `Bearer ${res.data.token}`;
          return api(original);
        } catch {
          clearAuthStorage();
        }
      } else if (!window.location.pathname.includes('/login')) {
        clearAuthStorage();
      }
    }
    return Promise.reject(error);
  }
);

export function clearAuthStorage() {
  localStorage.removeItem('matloop_token');
  localStorage.removeItem('matloop_refresh_token');
  localStorage.removeItem('matloop_user');
  localStorage.removeItem('reloop_token');
  localStorage.removeItem('reloop_user');
}

export function isBackendOfflineError(err) {
  if (!err?.response) return true;
  if ([502, 503, 504].includes(err.response.status)) return true;
  if (err.response.status === 500 && !err.response.data?.error && !err.response.data?.status) {
    return true;
  }
  return false;
}

export function getErrorMessage(err) {
  if (!err?.response || isBackendOfflineError(err)) {
    return i18n.t('errors.NETWORK_OFFLINE');
  }
  const status = err.response.status;
  const data = err?.response?.data;
  const code = data?.error;

  if (status === 403 && code === 'EMAIL_NOT_VERIFIED') {
    return i18n.t('errors.EMAIL_NOT_VERIFIED');
  }
  if (status === 429 || code === 'TOO_MANY_REQUESTS') {
    return data?.message || i18n.t('errors.TOO_MANY_REQUESTS');
  }
  if (status === 401) {
    return data?.message || i18n.t('errors.UNAUTHORIZED');
  }
  if (data?.fieldErrors) {
    const details = Object.entries(data.fieldErrors)
      .map(([k, v]) => `${k}: ${v}`)
      .join(' · ');
    return `${data.message || i18n.t('errors.GENERIC')} (${details})`;
  }
  return data?.message || (status === 403 ? i18n.t('errors.FORBIDDEN') : i18n.t('errors.GENERIC'));
}

export default api;
