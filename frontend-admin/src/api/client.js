import axios from 'axios';

/**
 * Docker: để trống → gọi /api qua nginx cùng origin (5174).
 * Dev local (npm run dev): vite proxy hoặc VITE_API_URL=http://localhost:8000
 */
const envBase = import.meta.env.VITE_API_URL?.replace(/\/$/, '') ?? '';

export const api = axios.create({
  baseURL: envBase,
  timeout: 120000,
});

api.interceptors.request.use((config) => {
  const token = localStorage.getItem('adminToken');
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

export function getApiBase() {
  return envBase || window.location.origin;
}

export function authHeaders() {
  const token = localStorage.getItem('adminToken');
  return token ? { Authorization: `Bearer ${token}` } : {};
}

export function formatApiError(error) {
  if (error.response?.data?.detail) {
    const d = error.response.data.detail;
    if (typeof d === 'string') {
      return d;
    }
    if (Array.isArray(d)) {
      return d.map((item) => item.msg || JSON.stringify(item)).join('; ');
    }
    if (d?.detail) {
      return typeof d.detail === 'string' ? d.detail : JSON.stringify(d.detail);
    }
    return JSON.stringify(d);
  }
  if (error.code === 'ERR_NETWORK' || error.message === 'Network Error') {
    return (
      'Không kết nối được API. Kiểm tra: docker compose up -d backend frontend-admin, ' +
      'rồi mở http://localhost:5174'
    );
  }
  return error.message || 'Lỗi không xác định';
}
