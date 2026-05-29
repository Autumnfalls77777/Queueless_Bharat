import { config } from '@/config';
import { apiClient } from '@/api/apiClient';
import { ENDPOINTS } from '@/api/endpoints';

const MOCK_USER = {
  id: 'user_123',
  name: 'Demo User',
  email: 'demo@example.com',
  role: 'citizen',
  avatarUrl: 'https://i.pravatar.cc/150?u=a042581f4e29026704d',
};

function normalizeRole(role) {
  const value = String(role || '').toUpperCase();
  if (['SUPER_ADMIN', 'STATE_ADMIN', 'OFFICE_ADMIN', 'STAFF_OPERATOR', 'ADMIN'].includes(value)) return 'admin';
  return 'citizen';
}

function normalizeUser(user) {
  if (!user) return null;
  return {
    ...user,
    name: user.name || user.display_name || user.email || 'User',
    role: normalizeRole(user.role),
  };
}

export const authService = {
  async login(email, password) {
    if (config.useMockData) {
      throw new Error('Admin login requires the backend database. Set VITE_USE_MOCK_DATA=false and start FastAPI.');
    }
    const data = await apiClient(ENDPOINTS.AUTH.LOGIN, {
      method: 'POST',
      body: JSON.stringify({ email, password }),
    });
    const token = data.token || data.access_token;
    localStorage.setItem(config.tokenKey, token);
    return { ...data, token, user: normalizeUser(data.user) };
  },

  async logout() {
    if (config.useMockData) {
      localStorage.removeItem(config.tokenKey);
      return;
    }
    try {
      await apiClient(ENDPOINTS.AUTH.LOGOUT, { method: 'POST' });
    } catch (e) {
      console.warn('Logout API failed, clearing local state anyway');
    }
    localStorage.removeItem(config.tokenKey);
  },

  async me() {
    const token = localStorage.getItem(config.tokenKey);
    if (!token) return null;

    if (config.useMockData) {
      return normalizeUser(MOCK_USER);
    }

    const user = await apiClient(ENDPOINTS.AUTH.ME);
    return normalizeUser(user);
  }
};
