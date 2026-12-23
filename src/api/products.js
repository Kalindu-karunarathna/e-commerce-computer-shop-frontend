import apiClient from "./client";

export async function list(config) {
  const response = await apiClient.get("/products", config);
  return response.data;
}

export async function search(query, config) {
  const response = await apiClient.get(
    `/products/search/${encodeURIComponent(query)}`,
    config
  );
  return response.data;
}

export async function get(productId, config) {
  const response = await apiClient.get(
    `/products/${encodeURIComponent(productId)}`,
    config
  );
  return response.data;
}

export async function create(productData) {
  const response = await apiClient.post("/products/", productData);
  return response.data;
}

export async function update(productId, productData) {
  const response = await apiClient.put(
    `/products/${encodeURIComponent(productId)}`,
    productData
  );
  return response.data;
}

export async function remove(productId) {
  const response = await apiClient.delete(
    `/products/${encodeURIComponent(productId)}`
  );
  return response.data;
}
