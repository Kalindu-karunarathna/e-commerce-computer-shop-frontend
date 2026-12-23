import apiClient from "./client";

export async function get(config = {}) {
  const response = await apiClient.get("/wishlist", config);
  return response.data;
}

export async function add(productId, config = {}) {
  const response = await apiClient.post(
    `/wishlist/${encodeURIComponent(productId)}`,
    undefined,
    config
  );
  return response.data;
}

export async function remove(productId, config = {}) {
  const response = await apiClient.delete(
    `/wishlist/${encodeURIComponent(productId)}`,
    config
  );
  return response.data;
}
