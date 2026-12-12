
import axios from 'axios';

const normalizeBaseUrl = (rawUrl) => {
  let cleaned = String(rawUrl || '')
    .trim()
    .replace(/^["']|["']$/g, '')
    .replace(/\/+$/, '');

  cleaned = cleaned.replace(/\/api$/i, '');

  if (!cleaned) {
    return import.meta.env.PROD
      ? 'https://metrocashier-production.up.railway.app'
      : 'http://localhost:3000';
  }

  if (/^https?:\/\//i.test(cleaned)) {
    return cleaned;
  }

  return `https://${cleaned}`;
};

const api = axios.create({
  baseURL: normalizeBaseUrl(import.meta.env.VITE_API_URL),
  headers: {
    'Content-Type': 'application/json'
  }
});

console.log("Backend API:", api.defaults.baseURL);

api.interceptors.request.use((config) => {
  const token = localStorage.getItem("token");

  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }

  return config;
});

api.interceptors.response.use(
  (response) => response,
  (error) => {
    const status = error.response?.status;
    const isLoginRequest = error.config?.url?.includes("/auth/login");

    if (status === 401 && !isLoginRequest) {
      localStorage.removeItem("token");
      localStorage.removeItem("role");
      localStorage.removeItem("username");

      if (window.location.pathname !== "/") {
        window.location.href = "/";
      }
    }

    return Promise.reject(error);
  }
);

export default api;
