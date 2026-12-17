// Centralized Admin API Client

const BASE_URL = import.meta.env.VITE_API_URL || "http://localhost:5007/api";


export async function adminFetch(endpoint, options = {}) {
  const url = `${BASE_URL}${endpoint.startsWith("/") ? "" : "/"}${endpoint}`;
  const headers = new Headers(options.headers);
  if (typeof options.body === "string" && !headers.has("Content-Type")) {
    headers.set("Content-Type", "application/json");
  }

  try {
    const res = await fetch(url, {
      ...options,
      headers,
      credentials: "include",
    });
    const responseText = await res.text();
    const data = responseText ? JSON.parse(responseText) : null;
    if (!res.ok) {
      throw new Error(data?.message || `Admin request failed with status ${res.status}`);
    }
    return data;
  } catch (err) {
    console.warn(`[Admin API] Error on ${endpoint}:`, err.message);
    throw err;
  }
}

// Admin Login
export async function loginAdminApi(email, password) {
  return await adminFetch("/admin/login", {
    method: "POST",
    body: JSON.stringify({ email, password }),
  });
}

// Dashboard Stats
export async function getDashboardStatsApi() {
  return adminFetch("/admin/stats");
}

export async function getSalesAnalyticsApi(months = 12) {
  return adminFetch(`/admin/sales-analytics?months=${months}`);
}

// Products Management
export async function getAdminProductsApi(page, limit = 10, search = "") {
  try {
    if (page !== undefined) {
      const params = new URLSearchParams({
        page: String(page),
        limit: String(limit),
      });
      if (search) params.set("search", search);
      return await adminFetch(`/products/paginated?${params}`);
    }
    const data = await adminFetch("/products");
    if (Array.isArray(data.items)) return data.items;
    return [];
  } catch {
    return page !== undefined ? { items: [], total: 0, totalPages: 1 } : [];
  }
}

export async function getPosProductsApi() {
  const data = await adminFetch("/products");
  return Array.isArray(data.items) ? data.items : [];
}

export async function addProductApi(formData, authStatus) {
  if (authStatus !== "ok") {
    throw new Error("A verified admin session is required to add products.");
  }

  const res = await fetch(`${BASE_URL}/products/add`, {
    method: "POST",
    credentials: "include",
    body: formData,
  });
  const data = await res.json();
  if (!res.ok) {
    throw new Error(data.message || `Product request failed with status ${res.status}`);
  }
  return data;
}

export async function updateProductApi(id, productData) {
  // If productData is a FormData (contains files), send it as multipart so
  // images are uploaded. Otherwise fall back to JSON for plain-object callers.
  const isFormData = productData instanceof FormData;
  if (isFormData) {
    const res = await fetch(`${BASE_URL}/products/${id}`, {
      method: "PUT",
      credentials: "include",
      body: productData, // browser sets correct multipart Content-Type automatically
    });
    const data = await res.json();
    if (!res.ok) {
      throw new Error(data?.message || `Product update failed with status ${res.status}`);
    }
    return data;
  }
  return await adminFetch(`/products/${id}`, {
    method: "PUT",
    body: JSON.stringify(productData),
  });
}

export async function deleteProductApi(id) {
  return await adminFetch(`/products/${id}`, {
    method: "DELETE",
  });
}

// Categories Management
export async function getAdminCategoriesApi() {
  try {
    const data = await adminFetch("/categories");
    if (Array.isArray(data.items)) return data.items;
    return [];
  } catch {
    return [];
  }
}

export async function createCategoryApi(categoryData) {
  return await adminFetch("/categories", {
    method: "POST",
    body: categoryData,
  });
}

export async function updateCategoryApi(id, categoryData) {
  if (categoryData instanceof FormData) {
    const res = await fetch(`${BASE_URL}/categories/${id}`, {
      method: "PUT",
      credentials: "include",
      body: categoryData,
    });
    const data = await res.json();
    if (!res.ok) {
      throw new Error(data?.message || `Category update failed with status ${res.status}`);
    }
    return data;
  }
  return await adminFetch(`/categories/${id}`, {
    method: "PUT",
    body: JSON.stringify(categoryData),
  });
}

export async function deleteCategoryApi(id) {
  return await adminFetch(`/categories/${id}`, {
    method: "DELETE",
  });
}

// Plant care guides management
export async function getPlantCareGuidesApi() {
  const data = await adminFetch("/plant-care-guides");
  return Array.isArray(data.items) ? data.items : [];
}

export async function createPlantCareGuideApi(guideData) {
  return adminFetch("/plant-care-guides", {
    method: "POST",
    body: JSON.stringify(guideData),
  });
}

export async function updatePlantCareGuideApi(id, guideData) {
  return adminFetch(`/plant-care-guides/${id}`, {
    method: "PUT",
    body: JSON.stringify(guideData),
  });
}

export async function deletePlantCareGuideApi(id) {
  return adminFetch(`/plant-care-guides/${id}`, {
    method: "DELETE",
  });
}

// Orders Management
export async function getAdminOrdersApi() {
  const data = await adminFetch("/admin/orders");
  return Array.isArray(data.items) ? data.items : [];
}

export async function updateOrderStatusApi(id, status) {
  return await adminFetch(`/admin/orders/${id}/status`, {
    method: "PATCH",
    body: JSON.stringify({ orderStatus: status }),
  });
}

// Customers Management
export async function getAdminCustomersApi(page = 1, limit = 10) {
  try {
    return await adminFetch(`/customers?page=${page}&limit=${limit}`);
  } catch (err) {
    console.error("Failed to fetch customers:", err);
    return { data: [], total: 0, totalPages: 1 };
  }
}

export async function createCustomerApi(userData) {
  return await adminFetch("/customers", {
    method: "POST",
    body: JSON.stringify(userData),
  });
}

// Leads Management
export async function getAdminLeadsApi(page = 1, limit = 10) {
  const params = new URLSearchParams({ page: String(page), limit: String(limit) });
  return await adminFetch(`/leads?${params}`);
}

export async function updateLeadStatusApi(id, status) {
  return await adminFetch(`/leads/${id}`, {
    method: "PUT",
    body: JSON.stringify({ status }),
  });
}

export async function deleteLeadStatusApi(id) {
  return await adminFetch(`/leads/${id}`, {
    method: "DELETE",
  });
}

// Proposals Management
export async function getAdminProposalsApi(page = 1, limit = 10) {
  const params = new URLSearchParams({ page: String(page), limit: String(limit) });
  const data = await adminFetch(`/proposals?${params}`);
  if (!Array.isArray(data?.proposals)) {
    throw new Error("The proposals response is invalid.");
  }
  return data;
}

export async function updateProposalApi(id, status) {
  return await adminFetch(`/proposals/${id}`, {
    method: "PUT",
    body: JSON.stringify({ status }),
  });
}

export async function deleteProposalApi(id) {
  return await adminFetch(`/proposals/${id}`, {
    method: "DELETE",
  });
}

// Testimonials Management
export async function getAdminTestimonialsApi() {
  try {
    const data = await adminFetch("/testimonials/admin");
    return { items: Array.isArray(data?.items) ? data.items : [] };
  } catch (err) {
    console.error("Failed to fetch admin testimonials:", err);
    return { items: [] };
  }
}

export async function setTestimonialApprovalApi(id, isApproved) {
  return await adminFetch(`/testimonials/admin/${id}/approval`, {
    method: "PATCH",
    body: JSON.stringify({ isApproved }),
  });
}

export async function deleteTestimonialApi(id) {
  return await adminFetch(`/testimonials/admin/${id}`, {
    method: "DELETE",
  });
}

// Sales POS API
export async function createSaleApi(saleData) {
  return await adminFetch("/sales", {
    method: "POST",
    body: JSON.stringify(saleData),
  });
}

export async function getSaleApi(id) {
  return await adminFetch(`/sales/${id}`);
}

export async function getSettingsApi() {
  return await adminFetch("/settings");
}

export async function updateSettingsApi(settings) {
  return await adminFetch("/settings", {
    method: "PUT",
    body: JSON.stringify(settings),
  });
}

export async function logoutApi() {
  return await adminFetch("/admin/logout");
}