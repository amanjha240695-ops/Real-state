import axios from 'axios';

const API_BASE_URL = import.meta.env.VITE_API_BASE_URL || 'http://localhost:5000/api/v1';

const api = axios.create({
  baseURL: API_BASE_URL,
  withCredentials: true,
  headers: {
    'Content-Type': 'application/json',
  },
});

const getValidToken = () => {
  const raw =
    localStorage.getItem('token') ||
    localStorage.getItem('accessToken') ||
    localStorage.getItem('authToken');

  if (!raw) return null;

  const cleaned = String(raw).replace(/^"|"$/g, '').trim();

  // Block invalid strings and non-JWT values
  if (
    !cleaned ||
    cleaned === 'null' ||
    cleaned === 'undefined' ||
    cleaned.split('.').length !== 3
  ) {
    localStorage.removeItem('token');
    localStorage.removeItem('accessToken');
    localStorage.removeItem('authToken');
    return null;
  }

  return cleaned;
};

// Request Interceptor: Send only a valid three-part JWT with every request
api.interceptors.request.use(
  (config) => {
    const token = getValidToken();
    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    } else {
      delete config.headers.Authorization;
    }
    return config;
  },
  (error) => Promise.reject(error)
);

// Response Interceptor: Clear stale tokens when a JWT is malformed or returns 401
api.interceptors.response.use(
  (response) => response.data,
  (error) => {
    const message =
      error.response?.data?.message ||
      error.message ||
      'Something went wrong with the server';

    if (
      error.response?.status === 401 ||
      message.toLowerCase().includes('jwt malformed') ||
      message.toLowerCase().includes('invalid token')
    ) {
      localStorage.removeItem('token');
      localStorage.removeItem('accessToken');
      localStorage.removeItem('authToken');
    }

    return Promise.reject(new Error(message));
  }
);

export default api;