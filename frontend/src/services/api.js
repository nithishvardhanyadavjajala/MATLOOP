import axios from 'axios';

const API_BASE_URL = import.meta.env.VITE_API_BASE_URL || '/api';

const api = axios.create({
  baseURL: API_BASE_URL,
  timeout: 12000,
});

api.interceptors.request.use((config) => {
  const token = localStorage.getItem('matloop_token') || localStorage.getItem('reloop_token');
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

api.interceptors.response.use(
  (response) => response,
  (error) => {
    if (error.response?.status === 401 && !window.location.pathname.includes('/login')) {
      localStorage.removeItem('matloop_token');
      localStorage.removeItem('matloop_user');
      localStorage.removeItem('reloop_token');
      localStorage.removeItem('reloop_user');
    }
    return Promise.reject(error);
  }
);

export function isBackendOfflineError(err) {
  if (!err?.response) return true;
  if ([502, 503, 504].includes(err.response.status)) return true;
  // Vite proxy returns HTTP 500 with an empty body when localhost:8080 is offline (ECONNREFUSED)
  if (err.response.status === 500 && !err.response.data?.error && !err.response.data?.status) {
    return true;
  }
  return false;
}

export function getErrorMessage(err) {
  if (!err?.response) {
    return 'Cannot connect to the app server. Make sure both the frontend (port 5173) and Spring Boot backend (port 8080) are running.';
  }
  if (isBackendOfflineError(err)) {
    return 'Cannot reach the Spring Boot backend (port 8080) or MySQL database. Start the backend server (./mvnw spring-boot:run) and verify MySQL is running.';
  }
  const data = err?.response?.data;
  if (!data) return err?.message || 'Request failed';
  if (data.fieldErrors) {
    const details = Object.entries(data.fieldErrors)
      .map(([k, v]) => `${k}: ${v}`)
      .join(' · ');
    return `${data.message || 'Validation failed'} (${details})`;
  }
  return data.message || 'Request failed';
}

export default api;
