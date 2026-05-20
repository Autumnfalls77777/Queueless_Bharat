export const config = {
  apiUrl: import.meta.env.VITE_API_URL || 'http://localhost:8000',
  enableAuth: import.meta.env.VITE_ENABLE_AUTH === 'true',
  useMockData: import.meta.env.VITE_USE_MOCK_DATA === 'true',
  tokenKey: 'queueless_auth_token',
};
