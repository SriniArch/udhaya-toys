function getCookie(name) {
  if (typeof document === 'undefined') return '';
  const match = document.cookie.match(new RegExp(`(?:^|; )${name}=([^;]*)`));
  return match ? decodeURIComponent(match[1]) : '';
}

async function request(path, options = {}) {
  const {
    method = 'GET',
    body,
    isFormData = false,
    headers: customHeaders = {}
  } = options;

  const headers = { ...customHeaders };
  if (!isFormData && body !== undefined && !headers['Content-Type']) {
    headers['Content-Type'] = 'application/json';
  }

  if (method !== 'GET' && method !== 'HEAD') {
    const csrf = getCookie('uwt_csrf');
    if (csrf) {
      headers['X-CSRF-Token'] = csrf;
    }
  }

  const response = await fetch(path, {
    method,
    credentials: 'include',
    headers,
    body: isFormData ? body : body !== undefined ? JSON.stringify(body) : undefined
  });

  let data = null;
  const contentType = response.headers.get('Content-Type') || '';
  if (contentType.includes('application/json')) {
    data = await response.json();
  }

  if (!response.ok) {
    const message = data?.error?.message || `Request failed (${response.status})`;
    const error = new Error(message);
    error.status = response.status;
    error.code = data?.error?.code;
    error.details = data?.error?.details;
    throw error;
  }

  return data;
}

// Public Storefront APIs
export function fetchProducts(params = {}) {
  const qs = new URLSearchParams();
  Object.entries(params).forEach(([k, v]) => {
    if (v !== undefined && v !== null && v !== '') {
      qs.set(k, String(v));
    }
  });
  const query = qs.toString();
  return request(`/api/products${query ? `?${query}` : ''}`);
}

export function fetchProductBySlug(slug) {
  return request(`/api/products/${encodeURIComponent(slug)}`);
}

export function fetchCategories() {
  return request('/api/categories');
}

export function fetchPublicSettings() {
  return request('/api/settings/public');
}

export function createOrder(payload) {
  return request('/api/orders', { method: 'POST', body: payload });
}

export function fetchOrderByReference(reference) {
  return request(`/api/orders/${encodeURIComponent(reference)}`);
}

// Admin APIs
export function adminLogin(email, password) {
  return request('/api/admin/login', {
    method: 'POST',
    body: { email, password }
  });
}

export function adminLogout() {
  return request('/api/admin/logout', { method: 'POST' });
}

export function fetchAdminMe() {
  return request('/api/admin/me');
}

export function fetchAdminDashboard() {
  return request('/api/admin/dashboard');
}

export function fetchAdminOrders(params = {}) {
  const qs = new URLSearchParams();
  Object.entries(params).forEach(([k, v]) => {
    if (v !== undefined && v !== null && v !== '') qs.set(k, String(v));
  });
  const query = qs.toString();
  return request(`/api/admin/orders${query ? `?${query}` : ''}`);
}

export function updateAdminOrder(id, payload) {
  return request(`/api/admin/orders/${id}`, {
    method: 'PATCH',
    body: payload
  });
}

export function fetchAdminProducts(params = {}) {
  const qs = new URLSearchParams();
  Object.entries(params).forEach(([k, v]) => {
    if (v !== undefined && v !== null && v !== '') qs.set(k, String(v));
  });
  const query = qs.toString();
  return request(`/api/admin/products${query ? `?${query}` : ''}`);
}

export function createAdminProduct(payload) {
  return request('/api/admin/products', {
    method: 'POST',
    body: payload
  });
}

export function updateAdminProduct(id, payload) {
  return request(`/api/admin/products/${id}`, {
    method: 'PUT',
    body: payload
  });
}

export function archiveAdminProduct(id) {
  return request(`/api/admin/products/${id}`, {
    method: 'DELETE'
  });
}

export function uploadAdminProductImages(id, files, altText = '') {
  const formData = new FormData();
  for (const file of files) {
    formData.append('images', file);
  }
  if (altText) formData.append('altText', altText);
  return request(`/api/admin/products/${id}/images`, {
    method: 'POST',
    body: formData,
    isFormData: true
  });
}

export function reorderAdminProductImages(id, imageIds) {
  return request(`/api/admin/products/${id}/images/reorder`, {
    method: 'PATCH',
    body: { imageIds }
  });
}

export function deleteAdminProductImage(id, imageId) {
  return request(`/api/admin/products/${id}/images/${imageId}`, {
    method: 'DELETE'
  });
}

export function fetchAdminSettings() {
  return request('/api/admin/settings');
}

export function updateAdminSettings(payload) {
  return request('/api/admin/settings', {
    method: 'PUT',
    body: payload
  });
}
