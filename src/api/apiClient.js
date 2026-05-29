import { config } from '@/config';

const MAIN_API_TIMEOUT_MS = 3000;
const NODE_API_TIMEOUT_MS = 3000;
const ML_API_TIMEOUT_MS = 8000;

/**
 * Generic API client for the main FastAPI backend (config.apiUrl).
 * Automatically attaches the JWT auth header when a token is present.
 * Throws enriched errors for centralised handling.
 */
export const apiClient = async (endpoint, options = {}) => {
  const token = localStorage.getItem(config.tokenKey);
  const defaultHeaders = {
    'Content-Type': 'application/json',
    ...(token ? { Authorization: `Bearer ${token}` } : {}),
  };

  const controller = new AbortController();
  const timeoutId = setTimeout(() => controller.abort(), MAIN_API_TIMEOUT_MS);

  try {
    const response = await fetch(`${config.apiUrl}${endpoint}`, {
      ...options,
      headers: {
        ...defaultHeaders,
        ...options.headers,
      },
      signal: controller.signal,
    });
    clearTimeout(timeoutId);

    if (!response.ok) {
      let errorMessage = 'An error occurred';
      try {
        const errorData = await response.json();
        errorMessage = errorData.message || errorData.detail || errorMessage;
      } catch {
        errorMessage = response.statusText;
      }
      const error = new Error(errorMessage);
      error.status = response.status;
      throw error;
    }

    if (response.status === 204) return null;
    return response.json();
  } catch (error) {
    clearTimeout(timeoutId);
    if (error.name === 'AbortError') {
      const timeoutError = new Error('Main FastAPI backend request timed out.');
      timeoutError.status = 408;
      timeoutError.isTimeout = true;
      timeoutError.serviceName = 'FastAPI Main Backend';
      throw timeoutError;
    }
    error.isNetworkError = true;
    error.serviceName = 'FastAPI Main Backend';
    throw error;
  }
};

/**
 * Generic API client for the Python ML FastAPI service (config.mlApiUrl).
 * Used for crowd snapshot, prediction and leave-time endpoints.
 */
export const mlApiClient = async (endpoint, options = {}) => {
  const defaultHeaders = { 'Content-Type': 'application/json' };

  const controller = new AbortController();
  const timeoutId = setTimeout(() => controller.abort(), ML_API_TIMEOUT_MS);

  try {
    const response = await fetch(`${config.mlApiUrl}${endpoint}`, {
      ...options,
      headers: {
        ...defaultHeaders,
        ...options.headers,
      },
      signal: controller.signal,
    });
    clearTimeout(timeoutId);

    if (!response.ok) {
      let errorMessage = 'ML API error';
      try {
        const errorData = await response.json();
        errorMessage = errorData.message || errorData.detail || errorMessage;
      } catch {
        errorMessage = response.statusText;
      }
      const error = new Error(errorMessage);
      error.status = response.status;
      throw error;
    }

    if (response.status === 204) return null;
    return response.json();
  } catch (error) {
    clearTimeout(timeoutId);
    if (error.name === 'AbortError') {
      const timeoutError = new Error('Python ML service request timed out.');
      timeoutError.status = 408;
      timeoutError.isTimeout = true;
      timeoutError.serviceName = 'Python ML Service';
      throw timeoutError;
    }
    error.isNetworkError = true;
    error.serviceName = 'Python ML Service';
    throw error;
  }
};

/**
 * Generic API client for the Node.js backend (Express) on port 5001.
 * Used for new incidents and broadcasts routes.
 */
export const nodeApiClient = async (endpoint, options = {}) => {
  const nodeApiUrl = import.meta.env.VITE_NODE_API_URL || 'http://localhost:5001';
  const defaultHeaders = { 'Content-Type': 'application/json' };

  const controller = new AbortController();
  const timeoutId = setTimeout(() => controller.abort(), NODE_API_TIMEOUT_MS);

  try {
    const response = await fetch(`${nodeApiUrl}${endpoint}`, {
      ...options,
      headers: {
        ...defaultHeaders,
        ...options.headers,
      },
      signal: controller.signal,
    });
    clearTimeout(timeoutId);

    if (!response.ok) {
      let errorMessage = 'Node API error';
      try {
        const errorData = await response.json();
        errorMessage = errorData.error || errorData.message || errorMessage;
      } catch {
        errorMessage = response.statusText;
      }
      const error = new Error(errorMessage);
      error.status = response.status;
      throw error;
    }

    if (response.status === 204) return null;
    return response.json();
  } catch (error) {
    clearTimeout(timeoutId);
    if (error.name === 'AbortError') {
      const timeoutError = new Error('Node.js Express backend request timed out.');
      timeoutError.status = 408;
      timeoutError.isTimeout = true;
      timeoutError.serviceName = 'Node.js Express Backend';
      throw timeoutError;
    }
    error.isNetworkError = true;
    error.serviceName = 'Node.js Express Backend';
    throw error;
  }
};
