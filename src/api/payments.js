import apiClient from "./client";

export async function getMethods(config = {}) {
  const response = await apiClient.get("/payments/methods", config);
  return response.data;
}

export async function startPayHere(orderId, config = {}) {
  const response = await apiClient.post(
    `/payments/payhere/${encodeURIComponent(orderId)}/checkout`,
    undefined,
    config
  );
  return response.data;
}
