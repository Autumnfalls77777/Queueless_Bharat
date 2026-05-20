export const ENDPOINTS = {
  AUTH: {
    LOGIN: '/auth/login',
    LOGOUT: '/auth/logout',
    ME: '/auth/me',
  },
  QUEUE: {
    OFFICES: '/queue/offices',
    OFFICE_DETAIL: (id) => `/queue/offices/${id}`,
    ANALYTICS: '/queue/analytics',
  }
};
