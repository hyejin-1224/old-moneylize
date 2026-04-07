import axios from 'axios';

const api = axios.create({
  baseURL: '/api/v1',
});

// Attach access token to every request
api.interceptors.request.use((config) => {
  const token = localStorage.getItem('accessToken');
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

// Auto-refresh on 401
api.interceptors.response.use(
  (res) => res,
  async (error) => {
    const originalRequest = error.config;
    const isAuthEndpoint = originalRequest.url?.startsWith('/auth/');
    if (error.response?.status === 401 && !originalRequest._retry && !isAuthEndpoint) {
      originalRequest._retry = true;
      const refreshToken = localStorage.getItem('refreshToken');
      if (refreshToken) {
        try {
          const { data } = await axios.post('/api/v1/auth/refresh', { refreshToken });
          const { accessToken, refreshToken: newRefresh } = data.data.token;
          localStorage.setItem('accessToken', accessToken);
          localStorage.setItem('refreshToken', newRefresh);
          originalRequest.headers.Authorization = `Bearer ${accessToken}`;
          return api(originalRequest);
        } catch {
          localStorage.removeItem('accessToken');
          localStorage.removeItem('refreshToken');
          window.location.href = '/login';
        }
      } else {
        window.location.href = '/login';
      }
    }
    return Promise.reject(error);
  }
);

export interface AuthTokens {
  accessToken: string;
  refreshToken: string;
}

export interface UserInfo {
  id: string;
  email: string;
  name: string;
  createdAt: string;
}

export async function register(email: string, password: string, name: string) {
  const { data } = await api.post<{ success: boolean; data: { user: UserInfo; token: AuthTokens } }>(
    '/auth/register',
    { email, password, name }
  );
  return data.data;
}

export async function login(email: string, password: string) {
  const { data } = await api.post<{ success: boolean; data: { token: AuthTokens } }>('/auth/login', {
    email,
    password,
  });
  return data.data;
}

export async function getMe() {
  const { data } = await api.get<{ success: boolean; data: { user: UserInfo } }>('/auth/me');
  return data.data;
}

export default api;
