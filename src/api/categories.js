import apiClient from "./client";

let cachedCategories = null;
let inflightCategoriesPromise = null;

export function clearCategoriesCache() {
  cachedCategories = null;
  inflightCategoriesPromise = null;
}

export async function list(config = {}) {
  const response = await apiClient.get("/categories", config);
  cachedCategories = Array.isArray(response.data) ? response.data : [];
  return cachedCategories;
}

export async function listCached(config = {}) {
  if (cachedCategories) {
    return cachedCategories;
  }
  if (!inflightCategoriesPromise) {
    inflightCategoriesPromise = list(config).finally(() => {
      inflightCategoriesPromise = null;
    });
  }
  return inflightCategoriesPromise;
}

export async function manage(config = {}) {
  const response = await apiClient.get("/categories/manage", config);
  return response.data;
}

export async function create(body) {
  const response = await apiClient.post("/categories", body);
  clearCategoriesCache();
  return response.data;
}

export async function update(id, body) {
  const response = await apiClient.put(
    `/categories/${encodeURIComponent(id)}`,
    body
  );
  clearCategoriesCache();
  return response.data;
}

export async function remove(id) {
  const response = await apiClient.delete(
    `/categories/${encodeURIComponent(id)}`
  );
  clearCategoriesCache();
  return response.data;
}
