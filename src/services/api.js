import axios from 'axios';

const API_URL = 'http://localhost:5000/api';

const api = axios.create({
  baseURL: API_URL,
  headers: {
    'Content-Type': 'application/json'
  }
});

// Request interceptor to add token
api.interceptors.request.use(
  (config) => {
    const token = localStorage.getItem('token');
    if (token) {
      config.headers['Authorization'] = `Bearer ${token}`;
    }
    return config;
  },
  (error) => {
    return Promise.reject(error);
  }
);

// Response interceptor to handle errors
api.interceptors.response.use(
  (response) => response,
  (error) => {
    if (error.response?.status === 401) {
      localStorage.removeItem('token');
      window.location.href = '/login';
    }
    return Promise.reject(error);
  }
);

export default api;

// Visitor service
export const visitorService = {
  getAll: (params) => api.get('/visitors', { params }),
  getById: (id) => api.get(`/visitors/${id}`),
  register: (data) => api.post('/visitors/register', data),
  checkIn: (visitorId) => api.post(`/visitors/${visitorId}/checkin`),
  checkOut: (visitorId) => api.post(`/visitors/${visitorId}/checkout`),
  getOverdue: () => api.get('/visitors/overdue'),
  createPreApproval: (data) => api.post('/visitors/pre-approval/request', data)
};

// Department service
export const departmentService = {
  getAll: () => api.get('/departments'),
  getDashboard: () => api.get('/departments/dashboard'),
  getStatistics: () => api.get('/departments/statistics')
};

// Auth service
export const authService = {
  login: (data) => api.post('/auth/login', data),
  register: (data) => api.post('/auth/register', data),
  getMe: () => api.get('/auth/me')
};

// Gate service
export const gateService = {
  getAll: () => api.get('/gates'),
  getStatistics: (id, params) => api.get(`/gates/${id}/statistics`, { params })
};