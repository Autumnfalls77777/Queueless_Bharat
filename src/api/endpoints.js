/**
 * API endpoint constants for the main FastAPI backend (port 8000)
 * and the Python ML FastAPI service (port 8001).
 */

// ── Main FastAPI backend endpoints ──────────────────────────────────────────
export const ENDPOINTS = {
  AUTH: {
    LOGIN:  '/api/v1/auth/login',
    LOGOUT: '/api/v1/auth/logout',
    ME:     '/api/v1/auth/me',
  },
  OFFICES: {
    LIST:   '/api/v1/public/offices',
    NEARBY: '/api/v1/public/offices/nearby',
    DETAIL: (id) => `/api/v1/public/offices/${id}`,
  },
  QUEUE: {
    LIVE:           (officeId) => `/api/v1/public/queues/live/${officeId}`,
    CALCULATE_COST: '/api/v1/public/queues/calculate-cost',
    BOOK:           '/api/v1/tokens/book',
  },
  TICKETS: {
    SUBMIT: '/api/tickets',
    LIST:   '/api/tickets',
    USER_LIST: (email) => `/api/tickets/user/${encodeURIComponent(email)}`,
    UPDATE_STATUS: (id) => `/api/tickets/${id}`,
  },
};

// ── Python ML service endpoints (port 8001) ──────────────────────────────────
export const ML_ENDPOINTS = {
  HEALTH:        '/health',
  SNAPSHOT:      (officeId, officeType = 'government') =>
                   `/queue/snapshot?office_id=${officeId}&office_type=${officeType}`,
  PUSH_SNAPSHOT: '/queue/push-snapshot',
  PREDICT:       '/queue/predict',
  LEAVE_TIME:    '/user/leave-time',
};
