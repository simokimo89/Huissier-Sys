/**
 * Huissier API Service Layer
 * Centralized HTTP client for communicating with the Express backend
 */

const API_BASE = import.meta.env.VITE_API_URL || 'http://localhost:5000/api';

/**
 * Get stored auth token from localStorage
 */
function getToken() {
  return localStorage.getItem('huissier_token');
}

/**
 * Get stored refresh token
 */
function getRefreshToken() {
  return localStorage.getItem('huissier_refresh_token');
}

/**
 * Store auth tokens
 */
export function setTokens(accessToken, refreshToken) {
  localStorage.setItem('huissier_token', accessToken);
  if (refreshToken) {
    localStorage.setItem('huissier_refresh_token', refreshToken);
  }
}

/**
 * Clear auth tokens on logout
 */
export function clearTokens() {
  localStorage.removeItem('huissier_token');
  localStorage.removeItem('huissier_refresh_token');
}

/**
 * Build request headers with authentication
 */
function buildHeaders(options = {}) {
  const headers = {
    'Content-Type': 'application/json',
    ...options.headers,
  };

  const token = getToken();
  if (token) {
    headers['Authorization'] = `Bearer ${token}`;
  }

  return headers;
}

/**
 * Handle API response and automatic token refresh
 */
async function handleResponse(response, requestBody) {
  if (response.status === 401 && getRefreshToken()) {
    // Try to refresh the token
    const refreshed = await refreshAccessToken();
    if (refreshed) {
      // Retry the original request with the new token
      const retryHeaders = buildHeaders();
      retryHeaders['Authorization'] = `Bearer ${getToken()}`;
      const retryResponse = await fetch(response.url, {
        method: response.method,
        headers: retryHeaders,
        body: requestBody || null,
      });
      return handleResponseData(retryResponse);
    }
    // Refresh failed, clear tokens
    clearTokens();
    window.location.href = '/login';
    throw new Error('انتهت الجلسة، الرجاء تسجيل الدخول مرة أخرى');
  }
  return handleResponseData(response);
}

/**
 * Parse response data
 */
async function handleResponseData(response) {
  const data = await response.json();
  if (!response.ok) {
    throw new ApiError(
      data.message || 'حدث خطأ في الاتصال بالخادم',
      response.status,
      data.details
    );
  }
  return data;
}

/**
 * Custom API Error class
 */
class ApiError extends Error {
  constructor(message, status, details) {
    super(message);
    this.status = status;
    this.details = details;
  }
}

export { ApiError };

/**
 * Refresh the access token
 */
async function refreshAccessToken() {
  try {
    const refreshToken = getRefreshToken();
    if (!refreshToken) return false;

    const response = await fetch(`${API_BASE}/auth/refresh`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ refreshToken }),
    });

    if (!response.ok) return false;

    const data = await response.json();
    setTokens(data.data.accessToken, data.data.refreshToken);
    return true;
  } catch {
    return false;
  }
}

/**
 * Generic request method
 */
async function request(method, path, body = null, options = {}) {
  const url = `${API_BASE}${path}`;
  const config = {
    method,
    headers: buildHeaders(options),
    ...(body && { body: JSON.stringify(body) }),
    ...options.fetchOptions,
  };

  const response = await fetch(url, config);
  return handleResponse(response, body ? JSON.stringify(body) : null);
}

// ─── Auth API ───────────────────────────────────────────

export const authApi = {
  login: (email, password) =>
    request('POST', '/auth/login', { email, password }),

  register: (data) =>
    request('POST', '/auth/register', data),

  me: () =>
    request('GET', '/auth/me'),

  logout: () => {
    const refreshToken = getRefreshToken();
    clearTokens();
    return request('POST', '/auth/logout', { refreshToken }).catch(() => {});
  },
  updateProfile: (data) =>
    request('PUT', '/auth/profile', data),

  changePassword: (currentPassword, newPassword) =>
    request('PUT', '/auth/password', { current_password: currentPassword, new_password: newPassword }),

  // ── User Management (Officer only) ─────────────────
  listUsers: (params = {}) => {
    const query = new URLSearchParams(params).toString();
    return request('GET', `/auth/users${query ? `?${query}` : ''}`);
  },

  getUser: (id) =>
    request('GET', `/auth/users/${id}`),

  updateUser: (id, data) =>
    request('PUT', `/auth/users/${id}`, data),

  toggleUserStatus: (id) =>
    request('DELETE', `/auth/users/${id}`),
};

// ─── Files API ──────────────────────────────────────────

export const filesApi = {
  list: (params = {}) => {
    const query = new URLSearchParams(params).toString();
    return request('GET', `/files${query ? `?${query}` : ''}`);
  },

  get: (id) =>
    request('GET', `/files/${id}`),

  create: (data) =>
    request('POST', '/files', data),

  update: (id, data) =>
    request('PUT', `/files/${id}`, data),

  delete: (id) =>
    request('DELETE', `/files/${id}`),
};

// ─── Reports API ────────────────────────────────────────

export const reportsApi = {
  list: (params = {}) => {
    const query = new URLSearchParams(params).toString();
    return request('GET', `/reports${query ? `?${query}` : ''}`);
  },

  get: (id) =>
    request('GET', `/reports/${id}`),

  create: (data) =>
    request('POST', '/reports', data),

  update: (id, data) =>
    request('PUT', `/reports/${id}`, data),

  sign: (id) =>
    request('POST', `/reports/${id}/sign`),

  delete: (id) =>
    request('DELETE', `/reports/${id}`),
};

// ─── Accounting API ─────────────────────────────────────

export const accountingApi = {
  list: (params = {}) => {
    const query = new URLSearchParams(params).toString();
    return request('GET', `/accounting${query ? `?${query}` : ''}`);
  },

  summary: () =>
    request('GET', '/accounting/summary'),

  create: (data) =>
    request('POST', '/accounting', data),

  update: (id, data) =>
    request('PUT', `/accounting/${id}`, data),

  delete: (id) =>
    request('DELETE', `/accounting/${id}`),
};

// ─── Media API ──────────────────────────────────────────

export const mediaApi = {
  upload: async (file, fileId, reportId) => {
    const formData = new FormData();
    formData.append('file', file);
    if (fileId) formData.append('file_id', fileId);
    if (reportId) formData.append('report_id', reportId);

    const token = getToken();
    const response = await fetch(`${API_BASE}/media/upload`, {
      method: 'POST',
      headers: { Authorization: `Bearer ${token}` },
      body: formData,
    });
    return handleResponseData(response);
  },

  uploadBase64: (data) =>
    request('POST', '/media/upload-base64', data),

  get: (id) =>
    request('GET', `/media/${id}`),

  delete: (id) =>
    request('DELETE', `/media/${id}`),
};

// ─── Documents API ──────────────────────────────────────

export const documentsApi = {
  list: (params = {}) => {
    const query = new URLSearchParams(params).toString();
    return request('GET', `/documents${query ? `?${query}` : ''}`);
  },

  generate: (data) =>
    request('POST', '/documents/generate', data),

  get: (id) =>
    request('GET', `/documents/${id}`),
};

// ─── Sync API ───────────────────────────────────────────

// ─── Activity API ────────────────────────────────────────

export const activityApi = {
  list: (params = {}) => {
    const query = new URLSearchParams(params).toString();
    return request('GET', `/activity${query ? `?${query}` : ''}`);
  },

  summary: () =>
    request('GET', '/activity/summary'),
};

export const syncApi = {
  sync: (clientId, operations) =>
    request('POST', '/sync', { client_id: clientId, operations }),

  pending: (clientId) =>
    request('GET', `/sync/pending/${clientId}`),

  status: () =>
    request('GET', '/sync/status'),
};

export default {
  auth: authApi,
  files: filesApi,
  reports: reportsApi,
  accounting: accountingApi,
  media: mediaApi,
  documents: documentsApi,
  sync: syncApi,
  activity: activityApi,
};
