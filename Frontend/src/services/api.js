import axios from 'axios';

const API = axios.create({
  baseURL: import.meta.env.VITE_API_URL || 'http://localhost:4000',
  withCredentials: true,
});

let accessToken = null;
let onTokenChange = null;
let isRefreshing = false;
let refreshQueue = [];

export function setAccessToken(token) {
  accessToken = token;
  if (onTokenChange) onTokenChange(token);
}

export function setOnTokenChange(fn) {
  onTokenChange = fn;
}

API.interceptors.request.use((config) => {
  if (accessToken) {
    config.headers.Authorization = `Bearer ${accessToken}`;
  }
  return config;
});

API.interceptors.response.use(
  (res) => res,
  async (error) => {
    const original = error.config || {};
    const url = original.url || '';

    if (
      error.response?.status === 401 &&
      !original._retry &&
      !url.includes('/auth/login') &&
      !url.includes('/auth/register')
    ) {
      original._retry = true;
      try {
        if (isRefreshing) {
          await new Promise((resolve, reject) => refreshQueue.push({ resolve, reject }));
        } else {
          isRefreshing = true;
          const r = await API.post('/auth/refresh');
          setAccessToken(r.data.accessToken);
          refreshQueue.forEach((p) => p.resolve());
          refreshQueue = [];
          isRefreshing = false;
        }
        if (accessToken) original.headers.Authorization = `Bearer ${accessToken}`;
        return API(original);
      } catch (e) {
        refreshQueue.forEach((p) => p.reject(e));
        refreshQueue = [];
        isRefreshing = false;
        setAccessToken(null);
      }
    }
    return Promise.reject(error);
  }
);

// Auth
export const login = (data) => API.post('/auth/login', data);
export const register = (data) => API.post('/auth/register', data);
export const refresh = () => API.post('/auth/refresh');
export const logout = () => API.post('/auth/logout');

// Tasks
export const getTasks = () => API.get('/tasks');
export const createTask = (data) => API.post('/tasks', data);
export const updateTask = (id, data) => API.put(`/tasks/${id}`, data);
export const deleteTask = (id) => API.delete(`/tasks/${id}`);
export const undoDelete = (id) => API.post(`/tasks/${id}/undo-delete`);

export default API;
