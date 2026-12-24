import apiClient from "./client";

export async function get(config = {}) {
  const response = await apiClient.get("/cart", config);
  return response.data;
}

export async function addItem(productId, quantity = 1, config = {}) {
  const response = await apiClient.post(
    "/cart/items",
    { productId, quantity },
    config
  );
  return response.data;
}

export async function setQuantity(productId, quantity, config = {}) {
  const response = await apiClient.put(
    `/cart/items/${encodeURIComponent(productId)}`,
    { quantity },
    config
  );
  return response.data;
}

export async function removeItem(productId, config = {}) {
  const response = await apiClient.delete(
    `/cart/items/${encodeURIComponent(productId)}`,
    config
  );
  return response.data;
}

export async function clear(config = {}) {
  const response = await apiClient.delete("/cart", config);
  return response.data;
}

export async function merge(items, config = {}) {
  const response = await apiClient.post("/cart/merge", { items }, config);
  return response.data;
}
