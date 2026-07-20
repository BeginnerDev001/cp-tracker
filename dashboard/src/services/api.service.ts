// ============================================================
// WHY THIS FILE EXISTS — CORE API CLIENT
//
// Configures an Axios instance with base URL parameters, timeout,
// content headers, request interceptors to auto-attach tokens, and
// response interceptors to handle authentication expiration (401).
// ============================================================

import axios from 'axios';

const API_BASE_URL = import.meta.env.VITE_API_URL || 'http://localhost:5000/api';

const api = axios.create({
  baseURL: API_BASE_URL,
  timeout: 10000,
  headers: {
    'Content-Type': 'application/json',
  },
});

// Request Interceptor: Inject Authorization JWT token dynamically
api.interceptors.request.use(
  (config) => {
    const token = localStorage.getItem('jwt_token');
    if (token && config.headers) {
      config.headers.Authorization = `Bearer ${token}`;
    }
    return config;
  },
  (error) => {
    return Promise.reject(error);
  }
);

// Response Interceptor: Catch global HTTP errors (specifically 401 Unauthorized)
api.interceptors.response.use(
  (response) => response,
  (error) => {
    if (error.response && error.response.status === 401) {
      console.warn('[API Client] Received 401 Unauthorized response. Purging expired auth token.');
      localStorage.removeItem('jwt_token');
      localStorage.removeItem('user_data');
      
      // Force reload page to kick back to login routing tree if page is visible
      if (typeof window !== 'undefined') {
        window.location.href = '/login';
      }
    }
    return Promise.reject(error);
  }
);

export default api;
