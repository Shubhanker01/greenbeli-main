// Centralized API Client for Nursery-fronted

const BASE_URL = import.meta.env.VITE_API_URL || "http://localhost:5007/api";
import axiosApi from "../lib/axios";

export function getToken() {
  return localStorage.getItem("nursery_user_token");
}

export const getLatestCategoriesApi = async (signal) => {
  const response = await axiosApi.get('/categories', { signal });
  return response.data; // Returns the array of categories
};

export const getBannersApi = async (signal) => {
  const response = await axiosApi.get('/banners', { signal });
  return response.data;
};

export function setToken(token) {
  if (token) localStorage.setItem("nursery_user_token", token);
  else localStorage.removeItem("nursery_user_token");
}

export function resolveImageUrl(url) {
  if (!url) return "https://images.unsplash.com/photo-1545241047-6083a3684587?auto=format&fit=crop&w=800&q=80";
  if (url.startsWith("http://") || url.startsWith("https://") || url.startsWith("data:")) return url;
  const backendOrigin = BASE_URL.replace(/\/api\/?$/, "");
  return `${backendOrigin}${url.startsWith("/") ? "" : "/"}${url}`;
}

export function getResponsiveImageProps(rawUrl, {
  widths = [360, 480, 720],
  defaultWidth = 600,
  quality = 80,
  sizes = "(min-width: 1024px) 33vw, (min-width: 640px) 50vw, 50vw"
} = {}) {
  const fullUrl = resolveImageUrl(rawUrl);

  // If it's an Unsplash URL, generate optimized responsive srcset
  if (fullUrl.includes("images.unsplash.com")) {
    try {
      const parsed = new URL(fullUrl);
      parsed.searchParams.set("auto", "format");
      parsed.searchParams.set("fit", "crop");
      parsed.searchParams.set("q", quality.toString());

      const srcSet = widths
        .map((w) => {
          const u = new URL(parsed.toString());
          u.searchParams.set("w", w.toString());
          return `${u.toString()} ${w}w`;
        })
        .join(", ");

      const defaultParsed = new URL(parsed.toString());
      defaultParsed.searchParams.set("w", defaultWidth.toString());

      return {
        src: defaultParsed.toString(),
        srcSet,
        sizes,
      };
    } catch {
      // Fallback below
    }
  }

  // Fallback for non-Unsplash or raw relative paths
  return {
    src: fullUrl,
    srcSet: undefined,
    sizes: undefined,
  };
}

export async function fetchApi(endpoint, options = {}) {
  const url = `${BASE_URL}${endpoint.startsWith("/") ? "" : "/"}${endpoint}`;
  const config = {
    ...options,
    headers: {
      "Content-Type": "application/json",
      ...options.headers,
    },
    credentials: "include",
  };

  try {
    const res = await fetch(url, config);
    const data = await res.json();
    if (!res.ok) {
      const error = new Error(data.message || `Request failed with status ${res.status}`);
      error.status = res.status;
      throw error;
    }
    return data;
  } catch (err) {
    console.warn(`[API] Error on ${endpoint}:`, err.message);
    throw err;
  }
}




// Unified API helper (callable as a function or via method helpers)
export async function api(endpoint, options = {}) {
  return fetchApi(endpoint, options);
}

api.get = (endpoint) => fetchApi(endpoint, { method: "GET" });
api.post = (endpoint, body) =>
  fetchApi(endpoint, {
    method: "POST",
    body: body instanceof FormData ? body : JSON.stringify(body),
  });
api.put = (endpoint, body) =>
  fetchApi(endpoint, {
    method: "PUT",
    body: body instanceof FormData ? body : JSON.stringify(body),
  });
api.patch = (endpoint, body) =>
  fetchApi(endpoint, {
    method: "PATCH",
    body: body instanceof FormData ? body : JSON.stringify(body),
  });
api.delete = (endpoint) => fetchApi(endpoint, { method: "DELETE" });

// Product API Service
export async function getProducts(params = {}) {
  const query = new URLSearchParams(params).toString();
  const data = await fetchApi(`/products?${query}`);
  if (!Array.isArray(data.items)) {
    throw new Error("The products response is invalid.");
  }
  return data.items;
}

export async function getProductsPaginated(params = {}) {
  const query = new URLSearchParams(params).toString();
  const data = await fetchApi(`/products?${query}`);
  return {
    items: Array.isArray(data.items) ? data.items : [],
    page: data.page || 1,
    limit: data.limit || 20,
    total: data.total || 0,
    hasMore: (data.page * data.limit) < data.total,
  };
}

export async function getProductBySlugOrId(idOrSlug) {
  const isObjectId = /^[a-f\d]{24}$/i.test(idOrSlug);
  const endpoint = isObjectId
    ? `/products/${encodeURIComponent(idOrSlug)}`
    : `/products/slug/${encodeURIComponent(idOrSlug)}`;
  const data = await fetchApi(endpoint);
  return data?._id ? data : null;
}

export async function getProductReviewsApi(productId) {
  const data = await fetchApi(`/products/${encodeURIComponent(productId)}/reviews`);
  if (!Array.isArray(data.reviews)) {
    throw new Error("The product reviews response is invalid.");
  }
  return data.reviews;
}

// Categories API Service
export async function getCategories() {
  const data = await fetchApi("/categories");
  if (!Array.isArray(data.items)) {
    throw new Error("The categories response is invalid.");
  }
  return data.items;
}

export async function getPlantCareGuidesApi(signal) {
  const data = await fetchApi("/plant-care-guides", { signal });
  if (!Array.isArray(data?.items)) {
    throw new Error("The plant care guides response is invalid.");
  }
  return data.items;
}

// Testimonials API Service
export async function getTestimonials() {
  const data = await fetchApi("/testimonials");
  if (!Array.isArray(data.items)) {
    throw new Error("The testimonials response is invalid.");
  }
  return data.items;
}

export async function submitTestimonial(formData) {
  try {
    return await fetchApi("/testimonials", {
      method: "POST",
      body: JSON.stringify(formData)
    })
  } catch {
    return { ok: true, message: "Failed to send testimonials" };
  }
}

// Leads API
export async function submitLead(leadData) {
  try {
    return await fetchApi("/leads/submit", {
      method: "POST",
      body: JSON.stringify(leadData),
    });
  } catch {
    return { success: false, message: "Some error occured" };
  }
}

// Proposals API
export async function submitProposal(proposalData) {
  return await fetchApi("/proposals", {
    method: "POST",
    body: JSON.stringify(proposalData),
  });
}

// User Auth APIs
export async function loginUser(email, password) {
  return await fetchApi("/login", {
    method: "POST",
    body: JSON.stringify({ email, password }),
  });
}

export async function registerUser(userData) {
  return await fetchApi("/register", {
    method: "POST",
    body: JSON.stringify(userData),
  });
}

export async function getCurrentUserProfile() {
  return await fetchApi("/me");
}

export async function getAuthSession() {
  try {
    const data = await fetchApi("/session");
    if (data.status === "unauthenticated") {
      return { user: null };
    }
    if (!data.user || typeof data.user.email !== "string") {
      throw new Error("The session response is invalid.");
    }
    return { user: data.user };
  } catch (error) {
    if (error.status === 401) {
      return { user: null };
    }
    throw error;
  }
}

export async function logoutUser() {
  return await fetchApi("/logout", { method: "POST" });
}

export async function updateUserProfile(profileData) {
  return await fetchApi("/update-profile", {
    method: "PUT",
    body: JSON.stringify(profileData),
  });
}

// Cart API
export async function getUserCart() {
  return await fetchApi("/cart");
}

export async function addToCartApi(productId, quantity = 1) {
  return await fetchApi("/cart/items", {
    method: "POST",
    body: JSON.stringify({ productId, quantity }),
  });
}

export async function updateCartQuantityApi(productId, quantity) {
  return await fetchApi(`/cart/items/${productId}`, {
    method: "PATCH",
    body: JSON.stringify({ quantity }),
  });
}

export async function removeFromCartApi(productId) {
  return await fetchApi(`/cart/items/${productId}`, {
    method: "DELETE",
  });
}

export async function clearCartApi() {
  return await fetchApi("/cart", {
    method: "DELETE",
  });
}

// Orders API
export async function createOrderApi(orderPayload) {
  return await fetchApi("/orders", {
    method: "POST",
    body: JSON.stringify(orderPayload),
  });
}

export async function getMyOrdersApi() {
  return await fetchApi("/orders");
}

export async function requestPasswordResetApi(email) {
  return await fetchApi("/forgot-password", {
    method: "POST",
    body: JSON.stringify({ email }),
  });
}

export async function validatePasswordResetTokenApi(token) {
  return await fetchApi(`/reset-password/validate?token=${encodeURIComponent(token)}`);
}

export async function changePasswordApi(token, password) {
  return await fetchApi("/reset-password", {
    method: "POST",
    body: JSON.stringify({ token, password }),
  });
}

export async function getSystemSettings() {
  return await fetchApi("/settings");
}

// Content API (Journal & FAQs)
export async function getJournalArticlesApi() {
  try {
    const data = await fetchApi("/content/journal");
    return Array.isArray(data?.items) ? data.items : [];
  } catch {
    return [];
  }
}

export async function getFaqsApi(category) {
  try {
    const query = category ? `?category=${encodeURIComponent(category)}` : "";
    const data = await fetchApi(`/content/faqs${query}`);
    return Array.isArray(data?.items) ? data.items : [];
  } catch {
    return [];
  }
}
