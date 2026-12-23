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

export async function send(body) {
  const response = await apiClient.post("/contact", body);
  return response.data;
}

export async function list(params = {}, config = {}) {
  const response = await apiClient.get("/contact", {
    ...config,
    params: cleanParams(params),
  });
  return response.data;
}

export async function setStatus(id, status) {
  const response = await apiClient.put(
    `/contact/${encodeURIComponent(id)}/status`,
    { status }
  );
  return response.data;
}

export async function remove(id) {
  const response = await apiClient.delete(
    `/contact/${encodeURIComponent(id)}`
  );
  return response.data;
}
