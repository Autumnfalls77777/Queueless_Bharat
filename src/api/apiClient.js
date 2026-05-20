import { config } from '@/config';

/**
 * A generic API client using fetch that automatically adds auth headers
 * and throws errors for centralized error handling.
 */
export const apiClient = async (endpoint, options = {}) => {
  if (config.useMockData) {
    // If we're strictly using mock data, this client shouldn't typically be called,
    // but we can throw an error or mock it here if needed.
    throw new Error('API Client called while useMockData is true. Ensure services handle mock data properly.');
  }

  const token = localStorage.getItem(config.tokenKey);
  const defaultHeaders = {
    'Content-Type': 'application/json',
    ...(token ? { Authorization: `Bearer ${token}` } : {}),
  };

  const response = await fetch(`${config.apiUrl}${endpoint}`, {
    ...options,
    headers: {
      ...defaultHeaders,
      ...options.headers,
    },
  });

  if (!response.ok) {
    let errorMessage = 'An error occurred';
    try {
      const errorData = await response.json();
      errorMessage = errorData.message || errorMessage;
    } catch (e) {
      errorMessage = response.statusText;
    }
    const error = new Error(errorMessage);
    error.status = response.status;
    throw error;
  }

  // Handle 204 No Content
  if (response.status === 204) {
    return null;
  }

  return response.json();
};
