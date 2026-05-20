import { config } from '@/config';
import { apiClient } from '@/api/apiClient';
import { ENDPOINTS } from '@/api/endpoints';
import { OFFICES } from '@/data/mockOffices';
import { ANALYTICS_OVERVIEW, HOURLY_CROWD_DATA, WEEKLY_CROWD_DATA, LIVE_TOKENS } from '@/data/mockAnalytics';

export const queueService = {
  async getOffices() {
    if (config.useMockData) {
      return new Promise((resolve) => {
        setTimeout(() => resolve(OFFICES), 600);
      });
    }
    return apiClient(ENDPOINTS.QUEUE.OFFICES);
  },

  async getOfficeDetail(id) {
    if (config.useMockData) {
      return new Promise((resolve, reject) => {
        setTimeout(() => {
          const office = OFFICES.find(o => o.id === id);
          if (office) resolve(office);
          else reject(new Error('Office not found'));
        }, 600);
      });
    }
    return apiClient(ENDPOINTS.QUEUE.OFFICE_DETAIL(id));
  },

  async getAnalytics() {
    if (config.useMockData) {
      return new Promise((resolve) => {
        setTimeout(() => resolve({
          overview: ANALYTICS_OVERVIEW,
          hourly: HOURLY_CROWD_DATA,
          weekly: WEEKLY_CROWD_DATA,
          liveTokens: LIVE_TOKENS
        }), 800);
      });
    }
    return apiClient(ENDPOINTS.QUEUE.ANALYTICS);
  }
};
