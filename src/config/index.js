/**
 * Centralised frontend configuration.
 *
 * VITE_API_URL        → Python FastAPI backend  (default: http://localhost:8000)
 * VITE_ML_API_URL     → Python ML FastAPI       (default: http://localhost:8001)
 * VITE_ENABLE_AUTH    → whether to enforce authentication (default: false)
 * VITE_USE_MOCK_DATA  → fallback to local mock data when services are offline
 *                        Set to "false" to use real APIs.
 */
export const config = {
  /** Main FastAPI backend base URL */
  apiUrl: import.meta.env.VITE_API_URL || 'http://localhost:8000',

  /** Python ML FastAPI base URL (crowd detection & predictions) */
  mlApiUrl: import.meta.env.VITE_ML_API_URL || 'http://localhost:8001',

  /** Whether auth is enforced (set to true in production) */
  enableAuth: import.meta.env.VITE_ENABLE_AUTH === 'true',

  /**
   * Fallback to mock data when APIs are unreachable.
   * In development set VITE_USE_MOCK_DATA=false to call real APIs.
   */
  useMockData: import.meta.env.VITE_USE_MOCK_DATA !== 'false',

  /** localStorage key used to store the JWT */
  tokenKey: 'queueless_auth_token',
};
