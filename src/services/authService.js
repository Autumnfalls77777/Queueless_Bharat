import { config } from '@/config';
import { apiClient } from '@/api/apiClient';
import { ENDPOINTS } from '@/api/endpoints';

const MOCK_USER = {
  id: 'user_123',
  name: 'Demo User',
  email: 'demo@example.com',
  role: 'admin', // or 'citizen' depending on testing needs
  avatarUrl: 'https://i.pravatar.cc/150?u=a042581f4e29026704d',
};

export const authService = {
  async login(email, password) {
    if (config.useMockData) {
      return new Promise((resolve) => {
        setTimeout(() => {
          localStorage.setItem(config.tokenKey, 'mock_token_123');
          resolve({ token: 'mock_token_123', user: MOCK_USER });
        }, 800);
      });
    }
    const data = await apiClient(ENDPOINTS.AUTH.LOGIN, {
      method: 'POST',
      body: JSON.stringify({ email, password }),
    });
    localStorage.setItem(config.tokenKey, data.token);
    return data;
  },

  async logout() {
    if (config.useMockData) {
      return new Promise((resolve) => {
        setTimeout(() => {
          localStorage.removeItem(config.tokenKey);
          resolve();
        }, 400);
      });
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
    if (!token && config.enableAuth) {
      throw new Error('No token found');
    }

    if (config.useMockData || !config.enableAuth) {
      return new Promise((resolve) => {
        setTimeout(() => {
          resolve(MOCK_USER);
        }, 500);
      });
    }

    return apiClient(ENDPOINTS.AUTH.ME);
  }
};
