import { apiRequest, clearAuthToken, setAuthToken } from './client.js';

export async function login({ email, password }) {
  const data = await apiRequest('/api/auth/login', {
    method: 'POST',
    body: { email, password },
    auth: false,
  });
  setAuthToken(data.token);
  return data;
}

export async function register({ name, email, password }) {
  const data = await apiRequest('/api/auth/register', {
    method: 'POST',
    body: { name, email, password },
    auth: false,
  });
  setAuthToken(data.token);
  return data;
}

export async function fetchCurrentUser() {
  const data = await apiRequest('/api/auth/me');
  return data.user;
}

export function logout() {
  clearAuthToken();
}
