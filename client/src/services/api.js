import axios from 'axios';

const resolveBaseUrl = () => {
  if (import.meta.env.VITE_API_URL) {
    return import.meta.env.VITE_API_URL;
  }
  if (
    typeof window !== 'undefined' &&
    (window.location.port === '3000' ||
      (window.location.hostname !== 'localhost' && window.location.hostname !== '127.0.0.1'))
  ) {
    return '/api';
  }
  return 'http://localhost:5000/api';
};

const api = axios.create({
  baseURL: resolveBaseUrl(),
  headers: {
    'Content-Type': 'application/json',
  },
  timeout: 15000,
});

export const getErrorMessage = (error, fallback = 'Something went wrong. Please try again.') => {
  return error?.response?.data?.message || error?.message || fallback;
};

export const checkHealth = async () => {
  const { data } = await api.get('/health');
  return data;
};

export const fetchApplications = async (params = {}) => {
  const cleanParams = {};
  if (params.status && params.status !== 'All') cleanParams.status = params.status;
  if (params.type && params.type !== 'All') cleanParams.type = params.type;
  if (params.search && params.search.trim()) cleanParams.search = params.search.trim();

  const { data } = await api.get('/applications', { params: cleanParams });
  return data.data || [];
};

export const fetchApplicationStats = async () => {
  const { data } = await api.get('/applications/stats');
  return data.data;
};

export const createApplication = async (payload) => {
  const { data } = await api.post('/applications', payload);
  return data.data;
};

export const updateApplication = async (id, payload) => {
  const { data } = await api.patch(`/applications/${id}`, payload);
  return data.data;
};

export const deleteApplication = async (id) => {
  const { data } = await api.delete(`/applications/${id}`);
  return data;
};

export default api;
