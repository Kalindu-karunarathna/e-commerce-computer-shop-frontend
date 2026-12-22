import apiClient from "./client";

export async function create(orderData) {
  const response = await apiClient.post("/orders", orderData);
  return response.data;
}

export async function list(config) {
  const response = await apiClient.get("/orders", config);
  return response.data;
}

export async function listAll(config) {
  const response = await apiClient.get("/orders/all", config);
  return response.data;
}

export async function updateStatus(orderId, payload) {
  const response = await apiClient.put(
    `/orders/${encodeURIComponent(orderId)}`,
    payload
  );
  return response.data;
}
