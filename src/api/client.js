const API_BASE = import.meta.env.VITE_API_BASE || '/api';

async function request(path, options = {}) {
  const res = await fetch(`${API_BASE}${path}`, {
    headers: {
      'Content-Type': 'application/json',
      ...(options.headers || {})
    },
    ...options
  });

  const payload = await res.json().catch(() => ({}));
  if (!res.ok) {
    throw new Error(payload.error || `Request failed (${res.status})`);
  }
  return payload;
}

export const api = {
  getHealth: () => request('/health'),
  getBranches: () => request('/branches').then((d) => d.branches),
  getProducts: () => request('/products').then((d) => d.products),
  createProduct: (body) => request('/products', { method: 'POST', body: JSON.stringify(body) }).then((d) => d.product),
  getInventory: (branchId, lowStock = false) => {
    const params = new URLSearchParams();
    if (branchId) params.set('branchId', branchId);
    if (lowStock) params.set('lowStock', 'true');
    const qs = params.toString();
    return request(`/inventory${qs ? `?${qs}` : ''}`).then((d) => d.inventory);
  },
  updateInventory: (id, body) =>
    request(`/inventory/${id}`, { method: 'PATCH', body: JSON.stringify(body) }).then((d) => d.item),
  getCustomers: (search = '') =>
    request(`/customers${search ? `?search=${encodeURIComponent(search)}` : ''}`).then((d) => d.customers),
  createCustomer: (body) =>
    request('/customers', { method: 'POST', body: JSON.stringify(body) }).then((d) => d.customer),
  getSuppliers: () => request('/suppliers').then((d) => d.suppliers),
  getSupplierOrders: (branchId) =>
    request(`/supplier-orders${branchId ? `?branchId=${branchId}` : ''}`).then((d) => d.orders),
  createSupplierOrder: (body) =>
    request('/supplier-orders', { method: 'POST', body: JSON.stringify(body) }).then((d) => d.order),
  receiveSupplierOrder: (id) =>
    request(`/supplier-orders/${id}/receive`, { method: 'PATCH' }).then((d) => d.order),
  createSale: (body) =>
    request('/sales', { method: 'POST', body: JSON.stringify(body) }).then((d) => d.sale),
  getDailyReport: (branchId, date) => {
    const params = new URLSearchParams();
    if (branchId) params.set('branchId', branchId);
    if (date) params.set('date', date);
    const qs = params.toString();
    return request(`/reports/daily${qs ? `?${qs}` : ''}`).then((d) => d.report);
  }
};
