import apiClient from "./client";

function cleanParams(params = {}) {
  const cleaned = {};
  Object.entries(params).forEach(([key, value]) => {
    if (value !== undefined && value !== null && value !== "") {
      cleaned[key] = value;
    }
  });
  return cleaned;
}

export async function create(payload, config = {}) {
  const response = await apiClient.post("/orders", payload, config);
  return response.data;
}

export async function list(params = {}, config = {}) {
  // Backwards-compatible when called as list({ signal }) directly
  if (params && "signal" in params && Object.keys(config).length === 0) {
    const response = await apiClient.get("/orders", params);
    return response.data;
  }
  const response = await apiClient.get("/orders", {
    ...config,
    params: cleanParams(params),
  });
  return response.data;
}

export async function listAll(params = {}, config = {}) {
  if (params && "signal" in params && Object.keys(config).length === 0) {
    const response = await apiClient.get("/orders/all", params);
    return response.data;
  }
  const response = await apiClient.get("/orders/all", {
    ...config,
    params: cleanParams(params),
  });
  return response.data;
}

export async function get(orderId, config = {}) {
  const response = await apiClient.get(
    `/orders/${encodeURIComponent(orderId)}`,
    config
  );
  return response.data;
}

export async function cancel(orderId, reason = "", config = {}) {
  const body = reason && reason.trim() ? { reason: reason.trim() } : {};
  const response = await apiClient.post(
    `/orders/${encodeURIComponent(orderId)}/cancel`,
    body,
    config
  );
  return response.data;
}

export async function updateStatus(orderId, { status, notes }, config = {}) {
  const payload = { status };
  if (notes !== undefined) {
    payload.notes = notes;
  }
  const response = await apiClient.put(
    `/orders/${encodeURIComponent(orderId)}`,
    payload,
    config
  );
  return response.data;
}

export async function updatePayment(
  orderId,
  { paymentStatus, note },
  config = {}
) {
  const response = await apiClient.put(
    `/orders/${encodeURIComponent(orderId)}/payment`,
    { paymentStatus, note },
    config
  );
  return response.data;
}
